/**
 * Licensed to the Apache Software Foundation (ASF) under one or more
 * contributor license agreements.  See the NOTICE file distributed with
 * this work for additional information regarding copyright ownership.
 * The ASF licenses this file to You under the Apache License, Version 2.0
 * (the "License"); you may not use this file except in compliance with
 * the License.  You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */
import { describe, expect, it } from 'vitest';

import { buildCards, type GlobalRuleData } from './global-rules';
import {
  type Decisions,
  deletions,
  fits,
  inspect,
  isProtective,
  nextAction,
  outOfPlace,
  planMigration,
  putBack,
  restoreWrites,
  ruleOutcomes,
  runMigration,
} from './global-rules-migration';

const KNOWN = new Set(['cors', 'gzip', 'request-id', 'real-ip']);
const rules = (map: Record<string, string[]>): GlobalRuleData[] =>
  Object.entries(map).map(([id, names]) => ({
    id,
    plugins: Object.fromEntries(names.map((name) => [name, { at: id }])),
  }));
const NONE: Decisions = { keep: {}, unknown: {}, empty: {} };

/** Runs the steps as a gateway of 3.15 or later accepts or refuses them. */
const run = (
  start: GlobalRuleData[],
  decisions: Decisions = NONE,
  known = KNOWN
) => {
  const plan = planMigration(start, known, decisions);
  const state = new Map(start.map((r) => [r.id, r.plugins ?? {}]));
  for (const step of plan.steps) {
    const now = [...state].map(([id, plugins]) => ({ id, plugins }));
    expect(nextAction(step, now)).toBe('write');
    if (!step.after) {
      state.delete(step.ruleId);
      continue;
    }
    for (const name of Object.keys(step.after)) {
      expect(known.has(name), `unknown ${name} written`).toBe(true);
      for (const [id, plugins] of state) {
        if (id !== step.ruleId) {
          expect(plugins[name], `${name} also in ${id}`).toBeUndefined();
        }
      }
    }
    state.set(step.ruleId, step.after);
  }
  const final = Object.fromEntries(state);
  expect(plan.final).toEqual(final);
  return { plan, final };
};
/** Like `run`, with plain checks, for the many runs of the exhaustive test. */
const runQuietly = (start: GlobalRuleData[], decisions: Decisions) => {
  const plan = planMigration(start, KNOWN, decisions);
  const state = new Map(start.map((r) => [r.id, r.plugins ?? {}]));
  for (const step of plan.steps) {
    const now = [...state].map(([id, plugins]) => ({ id, plugins }));
    if (nextAction(step, now) !== 'write') throw new Error('stale step');
    if (!step.after) {
      state.delete(step.ruleId);
      continue;
    }
    for (const name of Object.keys(step.after)) {
      const elsewhere = [...state].some(
        ([id, plugins]) => id !== step.ruleId && name in plugins
      );
      if (!KNOWN.has(name) || elsewhere) {
        throw new Error(`refused: ${JSON.stringify([start, decisions, step])}`);
      }
    }
    state.set(step.ruleId, step.after);
  }
  return { plan, final: Object.fromEntries(state) };
};
const standard = (...names: [string, string][]) =>
  Object.fromEntries(names.map(([name, at]) => [name, { [name]: { at } }]));

describe('inspect', () => {
  it('sorts out what needs a decision', () => {
    const found = inspect(
      rules({ a: ['gzip', 'gone'], gzip: ['gzip'], hollow: [], x: ['cors'] }),
      KNOWN
    );
    expect(found.duplicates).toEqual([
      { plugin: 'gzip', ruleIds: ['a', 'gzip'] },
    ]);
    expect(found.unknown).toEqual([{ ruleId: 'a', plugins: ['gone'] }]);
    expect(found.empty).toEqual(['hollow']);
    expect(found.nonStandard).toEqual(['a', 'x']);
  });
});

describe('planMigration', () => {
  it('leaves standard rules alone', () => {
    expect(run(rules({ gzip: ['gzip'] })).plan.steps).toEqual([]);
  });

  it('renames a rule by deleting it and creating it again', () => {
    const { plan, final } = run(rules({ old: ['gzip'] }));
    expect(plan.steps.map((s) => [s.ruleId, !!s.after])).toEqual([
      ['old', false],
      ['gzip', true],
    ]);
    expect(final).toEqual(standard(['gzip', 'old']));
    expect(plan.moved).toEqual(['gzip']);
  });

  it('moves the plugins of a rule one at a time', () => {
    const { plan, final } = run(rules({ mixed: ['gzip', 'cors'] }));
    expect(plan.steps.map((s) => s.ruleId)).toEqual([
      'mixed',
      'gzip',
      'mixed',
      'cors',
    ]);
    expect(final).toEqual(standard(['gzip', 'mixed'], ['cors', 'mixed']));
  });

  it('keeps the plugin that already has the name of its rule', () => {
    const { plan, final } = run(rules({ gzip: ['gzip', 'cors'] }));
    expect(plan.moved).toEqual(['cors']);
    expect(final).toEqual(standard(['gzip', 'gzip'], ['cors', 'gzip']));
  });

  it('frees a name before it is taken', () => {
    const { final } = run(rules({ gzip: ['cors'], other: ['gzip'] }));
    expect(final).toEqual(standard(['cors', 'gzip'], ['gzip', 'other']));
  });

  it('swaps two rules that hold the name of each other', () => {
    const { final } = run(rules({ gzip: ['cors'], cors: ['gzip'] }));
    expect(final).toEqual(standard(['cors', 'gzip'], ['gzip', 'cors']));
  });

  it('keeps the chosen copy of a duplicate', () => {
    const { final } = run(rules({ gzip: ['gzip'], b: ['gzip', 'cors'] }), {
      ...NONE,
      keep: { gzip: 'b' },
    });
    expect(final).toEqual(standard(['gzip', 'b'], ['cors', 'b']));
  });

  it('removes every copy when none is kept', () => {
    const { plan, final } = run(rules({ gzip: ['gzip'], b: ['gzip'] }), {
      ...NONE,
      keep: { gzip: null },
    });
    expect(final).toEqual({});
    expect(plan.dropped).toEqual([
      { ruleId: 'b', plugin: 'gzip' },
      { ruleId: 'gzip', plugin: 'gzip' },
    ]);
  });

  it('gets through duplicates that block each other', () => {
    const { final } = run(rules({ a: ['gzip', 'cors'], b: ['gzip', 'cors'] }), {
      ...NONE,
      keep: { gzip: 'a', cors: 'b' },
    });
    expect(final).toEqual(standard(['gzip', 'a'], ['cors', 'b']));
  });

  it('refuses to plan without a decision on every duplicate', () => {
    expect(() =>
      planMigration(rules({ a: ['gzip'], b: ['gzip'] }), KNOWN, NONE)
    ).toThrow('gzip');
  });

  it('drops unknown plugins and moves the rest', () => {
    const { plan, final } = run(rules({ a: ['gone', 'gzip'] }), {
      ...NONE,
      unknown: { a: 'drop' },
    });
    expect(final).toEqual(standard(['gzip', 'a']));
    expect(plan.dropped).toEqual([{ ruleId: 'a', plugin: 'gone' }]);
  });

  it('does not touch a rule that is left, and says what stays', () => {
    const { plan, final } = run(rules({ a: ['gone', 'gzip'], b: ['cors'] }), {
      ...NONE,
      unknown: { a: 'leave' },
    });
    expect(Object.keys(final).sort()).toEqual(['a', 'cors']);
    expect(plan.remaining).toEqual(['a']);
  });

  it('keeps only the copy of a rule that is left', () => {
    const start = rules({ a: ['gone', 'gzip'], b: ['gzip'] });
    expect(() =>
      planMigration(start, KNOWN, {
        ...NONE,
        unknown: { a: 'leave' },
        keep: { gzip: 'b' },
      })
    ).toThrow('gzip');
    const { final } = run(start, {
      ...NONE,
      unknown: { a: 'leave' },
      keep: { gzip: 'a' },
    });
    expect(Object.keys(final)).toEqual(['a']);
  });

  it('does not create over a rule that is left', () => {
    const { plan, final } = run(rules({ gzip: ['gone'], b: ['gzip'] }), {
      ...NONE,
      unknown: { gzip: 'leave' },
    });
    expect(plan.steps).toEqual([]);
    expect(plan.remaining).toEqual(['b', 'gzip']);
    expect(Object.keys(final)).toEqual(['gzip', 'b']);
  });

  it('deletes empty rules unless told to leave them', () => {
    expect(run(rules({ hollow: [] })).final).toEqual({});
    expect(
      run(rules({ hollow: [] }), { ...NONE, empty: { hollow: 'leave' } }).plan
        .steps
    ).toEqual([]);
  });

  it('ends without any issue', () => {
    const { final } = run(
      rules({ gzip: ['cors', 'real-ip'], cors: ['gzip'], z: ['request-id'] })
    );
    const left = Object.entries(final).map(([id, plugins]) => ({
      id,
      plugins,
    }));
    expect(buildCards(left, KNOWN).flatMap((c) => c.issues)).toEqual([]);
  });
});

describe('nextAction', () => {
  const step = { ruleId: 'a', before: { gzip: { v: 1, w: 2 } } };

  it('writes when the rule is as it was, in any order of keys', () => {
    expect(
      nextAction(step, [{ id: 'a', plugins: { gzip: { w: 2, v: 1 } } }])
    ).toBe('write');
  });

  it('skips a step that is already done', () => {
    expect(nextAction(step, [])).toBe('skip');
  });

  it('stops when the rule is something else', () => {
    expect(nextAction(step, [{ id: 'a', plugins: { cors: {} } }])).toBe('stop');
  });
});

describe('restoreWrites', () => {
  const plan = planMigration(rules({ mixed: ['gzip', 'cors'] }), KNOWN, NONE);
  const after = (done: number) => {
    const state = new Map(Object.entries(plan.start));
    for (const step of plan.steps.slice(0, done)) {
      if (step.after) state.set(step.ruleId, step.after);
      else state.delete(step.ruleId);
    }
    return [...state].map(([id, plugins]) => ({ id, plugins }));
  };

  it('has nothing to write when no plugin is out', () => {
    expect(restoreWrites(plan, 0, after(0))).toEqual([]);
    expect(restoreWrites(plan, 2, after(2))).toEqual([]);
  });

  it('puts a removed plugin back into its rule', () => {
    const [write] = restoreWrites(plan, 1, after(1));
    expect(write.ruleId).toBe('mixed');
    expect(write.plugins).toEqual({
      cors: { at: 'mixed' },
      gzip: { at: 'mixed' },
    });
    expect(restoreWrites(plan, 3, after(3))).toEqual([
      { ruleId: 'mixed', plugins: { cors: { at: 'mixed' } } },
    ]);
  });

  it('keeps what someone else wrote into the rule meanwhile', () => {
    const now = [{ id: 'mixed', plugins: { 'real-ip': {} } }];
    expect(restoreWrites(plan, 1, now)).toEqual([
      { ruleId: 'mixed', plugins: { 'real-ip': {}, gzip: { at: 'mixed' } } },
    ]);
  });

  it('leaves a plugin alone that is in a rule again', () => {
    const now = [{ id: 'other', plugins: { gzip: {} } }];
    expect(restoreWrites(plan, 1, now)).toEqual([]);
  });
});

describe('runMigration', () => {
  const start = rules({ mixed: ['gzip', 'cors'] });
  const plan = planMigration(start, KNOWN, NONE);

  const gateway = (refuse: (ruleId: string, call: number) => boolean) => {
    const state = new Map(start.map((r) => [r.id, r.plugins!]));
    const progress: number[] = [];
    let calls = 0;
    return {
      state: () => Object.fromEntries(state),
      progress,
      io: {
        read: async () => [...state].map(([id, plugins]) => ({ id, plugins })),
        write: async (
          ruleId: string,
          plugins?: (typeof start)[0]['plugins']
        ) => {
          if (refuse(ruleId, (calls += 1))) throw new Error(`no ${ruleId}`);
          if (plugins) state.set(ruleId, plugins);
          else state.delete(ruleId);
        },
        onProgress: (done: number) => progress.push(done),
      },
    };
  };

  it('runs every step and reports how far it is', async () => {
    const fake = gateway(() => false);
    expect(await runMigration(plan, 0, fake.io)).toEqual({ ok: true });
    expect(fake.state()).toEqual(plan.final);
    expect(fake.progress).toEqual([0, 1, 2, 3, 4]);
  });

  it('puts a plugin back when it cannot be created', async () => {
    const fake = gateway((ruleId) => ruleId === 'gzip');
    const result = await runMigration(plan, 0, fake.io);
    expect(result).toMatchObject({ ok: false, done: 1, restored: true });
    expect(fake.state()).toEqual({ mixed: start[0].plugins });
  });

  it('says so when putting back fails too', async () => {
    const fake = gateway((_, call) => call > 2);
    const result = await runMigration(plan, 0, fake.io);
    expect(result).toMatchObject({ ok: false, done: 1, restored: false });
  });

  it('goes on after steps that are done already', async () => {
    const fake = gateway(() => false);
    await fake.io.write('mixed', { cors: { at: 'mixed' } });
    expect(await runMigration(plan, 0, fake.io, { resume: true })).toEqual({
      ok: true,
    });
    expect(fake.state()).toEqual(plan.final);
  });

  it('stops when a rule is not what the plan was made from', async () => {
    const fake = gateway(() => false);
    await fake.io.write('mixed', { 'real-ip': {} });
    const result = await runMigration(plan, 0, fake.io);
    expect(result).toMatchObject({ ok: false, done: 0, changed: 'mixed' });
    expect(fake.state()).toEqual({ mixed: { 'real-ip': {} } });
  });
});

describe('every small set of rules', () => {
  const IDS = ['gzip', 'cors', 'z'];
  const NAMES = ['gzip', 'cors', 'request-id', 'gone'];
  // a rule is absent, or holds any subset of the plugins
  const SHAPES = [
    undefined,
    ...Array.from({ length: 2 ** NAMES.length }, (_, bits) =>
      NAMES.filter((_, i) => bits & (1 << i))
    ),
  ];

  function* decisions(start: GlobalRuleData[]): Generator<Decisions> {
    const found = inspect(start, KNOWN);
    for (const handling of ['drop', 'leave'] as const) {
      const unknown = Object.fromEntries(
        found.unknown.map((u) => [u.ruleId, handling])
      );
      let keeps: Decisions['keep'][] = [{}];
      for (const { plugin, ruleIds } of found.duplicates) {
        const left =
          handling === 'leave'
            ? ruleIds.filter((id) => id in unknown)
            : ([] as string[]);
        const choices = left.length ? left : [...ruleIds, null];
        keeps = keeps.flatMap((keep) =>
          choices.map((choice) => ({ ...keep, [plugin]: choice }))
        );
      }
      for (const keep of keeps) yield { keep, unknown, empty: {} };
    }
  }

  // thousands of plans, which takes longer than the default on a CI runner
  it('is migrated by writes the gateway accepts', () => {
    let count = 0;
    for (const a of SHAPES) {
      for (const b of SHAPES) {
        for (const c of SHAPES) {
          const map = Object.fromEntries(
            [a, b, c].flatMap((names, i) => (names ? [[IDS[i], names]] : []))
          );
          const start = rules(map);
          for (const choice of decisions(start)) {
            const { plan, final } = runQuietly(start, choice);
            // nothing is left over unless a rule was left as it is
            if (!Object.values(choice.unknown).includes('leave')) {
              expect(plan.remaining, JSON.stringify([map, choice])).toEqual([]);
            }
            // every kept plugin is still somewhere
            const after = new Set(Object.values(final).flatMap(Object.keys));
            for (const name of Object.values(map).flat()) {
              if (KNOWN.has(name) && choice.keep[name] !== null) {
                expect(after.has(name), JSON.stringify([map, choice])).toBe(
                  true
                );
              }
            }
            count += 1;
          }
        }
      }
    }
    expect(count).toBeGreaterThan(5000);
  }, 60_000);
});

describe('what can become of a rule', () => {
  const of = (
    id: string,
    plugins: string[],
    unknown: string[] = [],
    duplicates: string[] = []
  ) => ruleOutcomes(id, plugins, unknown, duplicates);

  it('names the change of a rule that needs no decision', () => {
    expect(of('old', ['gzip'])).toEqual([{ kind: 'rename', names: ['gzip'] }]);
    expect(of('old', ['cors', 'csrf'])).toEqual([
      { kind: 'split', names: ['cors', 'csrf'] },
    ]);
    expect(of('hollow', [])).toEqual([{ kind: 'delete', names: [] }]);
  });

  it('gives both ends when copies of a duplicate decide', () => {
    expect(of('gzip', ['gzip'], [], ['gzip'])).toEqual([
      { kind: 'none', names: ['gzip'] },
      { kind: 'delete', names: [] },
    ]);
    expect(of('x', ['echo', 'gzip'], [], ['gzip'])).toEqual([
      { kind: 'split', names: ['echo', 'gzip'] },
      { kind: 'rename', names: ['echo'] },
    ]);
  });

  it('starts with no change when unknown plugins may be left', () => {
    expect(of('x', ['ai', 'mine'], ['mine'])).toEqual([
      { kind: 'none', names: [] },
      { kind: 'rename', names: ['ai'] },
    ]);
    expect(of('x', ['mine'], ['mine'])).toEqual([
      { kind: 'none', names: [] },
      { kind: 'delete', names: [] },
    ]);
  });
});

describe('what a plan deletes for good', () => {
  it('lists the dropped copies with their configs and the empty rules', () => {
    const plan = planMigration(
      [
        { id: 'gzip', plugins: { gzip: { comp_level: 1 } } },
        { id: 'old', plugins: { gzip: { comp_level: 9 } } },
        { id: 'hollow', plugins: {} },
        { id: 'kept-hollow' },
      ],
      new Set(['gzip']),
      { keep: { gzip: 'gzip' }, unknown: {}, empty: { 'kept-hollow': 'leave' } }
    );
    expect(deletions(plan)).toEqual({
      plugins: [{ ruleId: 'old', plugin: 'gzip', config: { comp_level: 9 } }],
      emptyRules: ['hollow'],
    });
  });
});

describe('when a write does not go as told', () => {
  type Plugins = Record<string, Record<string, unknown>>;
  type Fault = 'refuse' | 'lose' | string | undefined;
  const gateway = (
    start: GlobalRuleData[],
    fault: (ruleId: string, call: number, plugins?: Plugins) => Fault = () =>
      undefined
  ) => {
    const state = new Map(start.map((r) => [r.id, r.plugins as Plugins]));
    const writes: string[] = [];
    let calls = 0;
    return {
      writes,
      state: () => Object.fromEntries(state),
      rules: () => [...state].map(([id, plugins]) => ({ id, plugins })),
      remove: (id: string) => state.delete(id),
      io: {
        read: async () => [...state].map(([id, plugins]) => ({ id, plugins })),
        write: async (ruleId: string, plugins?: Plugins) => {
          const how = fault(ruleId, (calls += 1), plugins);
          if (how && how !== 'lose') {
            throw new Error(how === 'refuse' ? `no ${ruleId}` : how);
          }
          writes.push(`${plugins ? 'put' : 'delete'} ${ruleId}`);
          if (plugins) state.set(ruleId, plugins);
          else state.delete(ruleId);
          // done by the gateway, but the answer never arrives
          if (how === 'lose') throw new Error('timeout');
        },
        onProgress: () => undefined,
      },
    };
  };

  it('puts back what a removal took although its answer was lost', async () => {
    const start = rules({ old: ['request-id'] });
    const plan = planMigration(start, KNOWN, NONE);
    const fake = gateway(start, (_, call) => (call === 2 ? 'lose' : undefined));
    const result = await runMigration(plan, 0, fake.io);
    expect(result).toMatchObject({ ok: false, done: 0, restored: true });
    expect(fake.state()).toEqual({ old: start[0].plugins });
  });

  it('counts the step that was running when the page was closed', () => {
    const plan = planMigration(rules({ old: ['request-id'] }), KNOWN, NONE);
    expect(outOfPlace(plan, 0, []).map((p) => p.name)).toEqual(['request-id']);
    expect(restoreWrites(plan, 0, [])).toEqual([
      { ruleId: 'old', plugins: { 'request-id': { at: 'old' } } },
    ]);
  });

  it('does not call it restored while another copy is in the way', async () => {
    const start = rules({ cors: ['gzip', 'cors'], z: ['gzip', 'cors'] });
    const plan = planMigration(start, KNOWN, {
      ...NONE,
      keep: { gzip: 'cors', cors: 'z' },
    });
    const fake = gateway(start, (id, _, plugins) =>
      id === 'z' && plugins && !('gzip' in plugins) ? 'refuse' : undefined
    );
    // the unchanged writes before the start are refused as duplicates
    const write = fake.io.write;
    fake.io.write = async (id, plugins) => {
      if (plugins && id in plan.start && plugins === plan.start[id]) {
        throw new Error("plugin 'gzip' already exists in global rule");
      }
      return write(id, plugins);
    };
    const result = await runMigration(plan, 0, fake.io);
    expect(result).toMatchObject({ ok: false, restored: false });
    expect(!result.ok && result.lost).toContain('gzip');
  });

  it('puts the other plugins back when one is refused', async () => {
    const plan = planMigration(rules({ old: ['gzip'] }), KNOWN, NONE);
    const out: typeof plan = {
      ...plan,
      pending: [
        [
          { from: 'a', to: 'gzip', plugins: { gzip: {} } },
          { from: 'a', to: 'cors', plugins: { cors: {} } },
          { from: 'b', to: 'real-ip', plugins: { 'real-ip': {} } },
        ],
      ],
    };
    const fake = gateway([], (_, __, plugins) =>
      plugins && 'gzip' in plugins ? 'refuse' : undefined
    );
    expect(await putBack(out, 1, fake.io)).toEqual(['gzip']);
    expect(fake.state()).toEqual({
      a: { cors: {} },
      b: { 'real-ip': {} },
    });
  });

  it('does not create what someone else has deleted', async () => {
    const start = rules({ old: ['request-id'] });
    const plan = planMigration(start, KNOWN, NONE);
    const fake = gateway(start);
    fake.remove('old');
    const result = await runMigration(plan, 0, fake.io);
    expect(result).toMatchObject({ ok: false, changed: 'old' });
    expect(fake.state()).toEqual({});
  });

  it('removes nothing when a rule cannot be written as it is', async () => {
    const start = rules({ old: ['request-id'] });
    const plan = planMigration(start, KNOWN, NONE);
    const fake = gateway(start, () => 'invalid configuration');
    const result = await runMigration(plan, 0, fake.io);
    expect(result).toMatchObject({ ok: false, done: 0, rejected: 'old' });
    expect(fake.writes).toEqual([]);
  });

  it('removes nothing when the progress cannot be kept', async () => {
    const start = rules({ old: ['request-id'] });
    const plan = planMigration(start, KNOWN, NONE);
    const fake = gateway(start);
    const result = await runMigration(plan, 0, {
      ...fake.io,
      onProgress: () => {
        throw new Error('quota');
      },
    });
    expect(result).toMatchObject({ ok: false, restored: true });
    expect(fake.state()).toEqual({ old: start[0].plugins });
  });

  it('fits only the rules a record was made on', () => {
    const start = rules({ old: ['request-id'], gzip: ['gzip'] });
    const plan = planMigration(start, KNOWN, NONE);
    expect(fits(plan, 0, start)).toBe(true);
    // the first step is done, the record does not say so yet
    expect(fits(plan, 0, rules({ gzip: ['gzip'] }))).toBe(true);
    expect(fits(plan, 0, [])).toBe(false);
    expect(fits(plan, 0, rules({ old: ['cors'], gzip: ['gzip'] }))).toBe(false);
  });

  it('lists an empty rule whatever its ID', () => {
    const plan = planMigration([{ id: 'constructor' }], KNOWN, NONE);
    expect(deletions(plan).emptyRules).toEqual(['constructor']);
  });

  it('knows the plugins that protect', () => {
    for (const name of [
      'ai-rate-limiting',
      'graphql-limit-count',
      'ldap-auth-advanced',
      'jwe-decrypt',
      'request-validation',
      'oas-validator',
      'client-control',
      'api-breaker',
      'ai-aws-content-moderation',
      'ai-aliyun-content-moderation',
      'data-mask',
    ]) {
      expect(isProtective(name), name).toBe(true);
    }
    expect(isProtective('gzip')).toBe(false);
  });
});
