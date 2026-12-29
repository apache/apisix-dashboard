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
import type { Dropped, GlobalRuleData, PluginConf } from './global-rules';

type Plugins = Record<string, PluginConf>;

export type Decisions = {
  /** The rule whose copy of a duplicated plugin is kept, `null` for none. */
  keep: Record<string, string | null>;
  /** For a rule with unknown plugins. It is left as it is unless dropped. */
  unknown: Record<string, 'drop' | 'leave'>;
  /** For a rule without a plugin. It is deleted unless left. */
  empty: Record<string, 'delete' | 'leave'>;
};

/** One write of one rule. Without `after` the rule is deleted. */
export type MigrationStep = {
  ruleId: string;
  before?: Plugins;
  after?: Plugins;
};

/** Plugins that are out of their rule and not yet written anywhere again. */
type Pending = { from: string; to: string; plugins: Plugins };

export type MigrationPlan = {
  start: Record<string, Plugins>;
  steps: MigrationStep[];
  /** What is out after each step. */
  pending: Pending[][];
  final: Record<string, Plugins>;
  /** The plugins that do not run between two of the steps. */
  moved: string[];
  dropped: Dropped[];
  /** The rules that are still not in the standard form afterwards. */
  remaining: string[];
  /** The rules to write unchanged before the start, to see that they can be. */
  precheck: string[];
};

const entries = (rule: GlobalRuleData) => Object.entries(rule.plugins ?? {});

const holders = (rules: readonly GlobalRuleData[]) => {
  const found = new Map<string, string[]>();
  for (const rule of rules) {
    for (const [name] of entries(rule)) {
      found.set(name, [...(found.get(name) ?? []), rule.id]);
    }
  }
  return found;
};

const isStandard = (id: string, plugins: Plugins) => {
  const names = Object.keys(plugins);
  return names.length === 1 && names[0] === id;
};

/** What stands between the rules and the standard form. */
export const inspect = (
  rules: readonly GlobalRuleData[],
  known: ReadonlySet<string>
) => ({
  duplicates: [...holders(rules)]
    .filter(([, ids]) => ids.length > 1)
    .map(([plugin, ids]) => ({ plugin, ruleIds: [...ids].sort() }))
    .sort((a, b) => a.plugin.localeCompare(b.plugin)),
  unknown: rules
    .map((rule) => ({
      ruleId: rule.id,
      plugins: entries(rule)
        .map(([name]) => name)
        .filter((name) => !known.has(name)),
    }))
    .filter((found) => found.plugins.length > 0),
  empty: rules.filter((r) => entries(r).length === 0).map((r) => r.id),
  nonStandard: rules
    .filter((r) => entries(r).length > 0 && !isStandard(r.id, r.plugins!))
    .map((r) => r.id)
    .sort(),
});

/**
 * The writes that bring the rules to one plugin per rule named after it, as a
 * gateway of 3.15 or later accepts them: it refuses a rule with a plugin that
 * another rule has, and has no transaction. So a plugin is taken out of its
 * rule first and written again right after.
 */
export const planMigration = (
  rules: readonly GlobalRuleData[],
  known: ReadonlySet<string>,
  decisions: Decisions
): MigrationPlan => {
  const found = inspect(rules, known);
  const left = new Set([
    ...found.unknown
      .map((u) => u.ruleId)
      .filter((id) => decisions.unknown[id] !== 'drop'),
    ...found.empty.filter((id) => decisions.empty[id] === 'leave'),
  ]);

  const kept = new Map<string, string | null>();
  for (const { plugin, ruleIds } of found.duplicates) {
    const choice = decisions.keep[plugin];
    const fixed = ruleIds.filter((id) => left.has(id));
    const allowed =
      fixed.length > 0
        ? typeof choice === 'string' && fixed.includes(choice)
        : choice === null ||
          (typeof choice === 'string' && ruleIds.includes(choice));
    if (!allowed) throw new Error(`no valid decision on ${plugin}`);
    kept.set(plugin, choice!);
  }
  const wanted = (ruleId: string, plugin: string) =>
    known.has(plugin) && (!kept.has(plugin) || kept.get(plugin) === ruleId);

  const open = rules.filter((rule) => !left.has(rule.id));
  const byId = new Map(rules.map((rule) => [rule.id, rule]));

  // a plugin cannot move when the rule of its name will not become free
  const blocked = new Set<string>();
  for (let size = -1; size !== blocked.size;) {
    size = blocked.size;
    for (const rule of open) {
      for (const [name] of entries(rule)) {
        const taken = byId.get(name);
        if (name === rule.id || !wanted(rule.id, name) || !taken) continue;
        const stuck =
          left.has(taken.id) ||
          entries(taken).some(
            ([other]) => wanted(taken.id, other) && blocked.has(other)
          );
        if (stuck) blocked.add(name);
      }
    }
  }

  const stays = (ruleId: string, plugin: string) =>
    wanted(ruleId, plugin) && (plugin === ruleId || blocked.has(plugin));
  const dropped: Dropped[] = open
    .flatMap((rule) =>
      entries(rule)
        .filter(([name]) => !wanted(rule.id, name))
        .map(([plugin]) => ({ ruleId: rule.id, plugin }))
    )
    .sort(
      (a, b) =>
        a.ruleId.localeCompare(b.ruleId) || a.plugin.localeCompare(b.plugin)
    );

  const start = Object.fromEntries(rules.map((r) => [r.id, r.plugins ?? {}]));
  const state = new Map(Object.entries(start));
  const steps: MigrationStep[] = [];
  const pending: Pending[][] = [];
  let out: Pending[] = [];
  const moved: string[] = [];

  const accepts = (ruleId: string, plugins: Plugins) =>
    Object.keys(plugins).every(
      (name) =>
        known.has(name) &&
        [...state].every(([id, other]) => id === ruleId || !(name in other))
    );

  const write = (ruleId: string, after?: Plugins) => {
    steps.push({ ruleId, before: state.get(ruleId), after });
    if (after) state.set(ruleId, after);
    else state.delete(ruleId);
    pending.push(out);
  };

  // what a rule still has to lose
  const leaving = (ruleId: string) =>
    Object.keys(state.get(ruleId) ?? {}).filter(
      (name) => byId.has(ruleId) && !left.has(ruleId) && !stays(ruleId, name)
    );
  // a rule that was written again holds only what belongs there
  const done = new Set<string>();
  const sources = () =>
    open.filter((r) => !done.has(r.id) && leaving(r.id).length > 0);
  const isDropped = (ruleId: string, name: string) => !wanted(ruleId, name);

  const take = (ruleId: string, names: string[]) => {
    const plugins = state.get(ruleId)!;
    const rest = Object.fromEntries(
      Object.entries(plugins).filter(([name]) => !names.includes(name))
    );
    const empty = Object.keys(rest).length === 0;
    out = [
      ...out,
      ...names
        .filter((name) => !isDropped(ruleId, name))
        .map((name) => ({
          from: ruleId,
          to: name,
          plugins: { [name]: plugins[name] },
        })),
    ];
    write(ruleId, empty ? undefined : rest);
  };

  /** The removals the gateway accepts now, the most useful first. */
  const removal = () => {
    const options = sources().flatMap((rule) => {
      const names = leaving(rule.id);
      const drops = names.filter((n) => isDropped(rule.id, n));
      const moves = names.filter((n) => !isDropped(rule.id, n));
      const sets = [
        ...(drops.length ? [{ names: drops, rank: 0 }] : []),
        ...moves.map((name) => ({
          names: [...drops, name],
          // better a plugin that can be written again at once
          rank: state.has(name) ? 2 : 1,
        })),
      ];
      return sets.map((set) => ({ ruleId: rule.id, ...set }));
    });
    return options
      .filter(({ ruleId, names }) => {
        const rest = Object.fromEntries(
          Object.entries(state.get(ruleId)!).filter(([n]) => !names.includes(n))
        );
        return Object.keys(rest).length === 0 || accepts(ruleId, rest);
      })
      .sort((a, b) => a.rank - b.rank)[0];
  };

  for (const id of found.empty) {
    if (!left.has(id)) write(id);
  }

  for (;;) {
    const ready = out.find((p) => !state.has(p.to) && accepts(p.to, p.plugins));
    if (ready) {
      out = out.filter((p) => p !== ready);
      write(ready.to, ready.plugins);
      done.add(ready.to);
      moved.push(...Object.keys(ready.plugins));
      continue;
    }
    const next = removal();
    if (next) {
      take(next.ruleId, next.names);
      continue;
    }
    const [stuck] = sources();
    if (!stuck) break;
    // no write of this rule is accepted, but deleting it always is
    const plugins = state.get(stuck.id)!;
    const staying = Object.fromEntries(
      Object.entries(plugins).filter(([name]) => stays(stuck.id, name))
    );
    if (Object.keys(staying).length > 0) {
      out = [...out, { from: stuck.id, to: stuck.id, plugins: staying }];
    }
    out = [
      ...out,
      ...leaving(stuck.id)
        .filter((name) => !isDropped(stuck.id, name))
        .map((name) => ({
          from: stuck.id,
          to: name,
          plugins: { [name]: plugins[name] },
        })),
    ];
    write(stuck.id);
  }
  if (out.length > 0) {
    throw new Error(`cannot place ${out.map((p) => p.to).join(', ')}`);
  }

  const final = Object.fromEntries(state);
  const counts = holders(
    Object.entries(final).map(([id, plugins]) => ({ id, plugins }))
  );
  const remaining = Object.entries(final)
    .filter(
      ([id, plugins]) =>
        !isStandard(id, plugins) ||
        !known.has(id) ||
        (counts.get(id)?.length ?? 0) > 1
    )
    .map(([id]) => id)
    .sort();

  // a plugin the gateway no longer accepts could not be written back once out;
  // a rule with unknown plugins cannot be written as it is anyway
  const precheck = [...new Set(pending.flat().map((p) => p.from))]
    .filter((id) => Object.keys(start[id]).every((name) => known.has(name)))
    .sort();

  return { start, steps, pending, final, moved, dropped, remaining, precheck };
};

// the Admin API gives the keys of an object in no particular order
const canonical = (value: unknown): string =>
  JSON.stringify(value, (_, v: unknown) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(
          Object.entries(v).sort(([a], [b]) => a.localeCompare(b))
        )
      : v
  ) ?? '';

/**
 * Whether a step can be run on the rules as they are: `skip` when it is done
 * already, `stop` when the rule is not what the plan was made from.
 */
export const nextAction = (
  step: MigrationStep,
  rules: readonly GlobalRuleData[]
): 'write' | 'skip' | 'stop' => {
  const rule = rules.find((r) => r.id === step.ruleId);
  const now = canonical(rule && (rule.plugins ?? {}));
  if (now === canonical(step.before)) return 'write';
  if (now === canonical(step.after)) return 'skip';
  return 'stop';
};

const holds = (
  rules: readonly GlobalRuleData[],
  name: string,
  config: PluginConf
) =>
  rules.some(
    (r) =>
      r.plugins?.[name] !== undefined &&
      canonical(r.plugins[name]) === canonical(config)
  );

/**
 * The plugins whose config is in no rule after the first `done` steps. The step
 * after them counts too: it may have run although nothing says so, when its
 * answer was lost or the page was closed.
 */
export const outOfPlace = (
  plan: MigrationPlan,
  done: number,
  rules: readonly GlobalRuleData[]
) => {
  const found = new Map<
    string,
    { from: string; name: string; config: PluginConf }
  >();
  for (const { from, plugins } of [
    ...(plan.pending[done - 1] ?? []),
    ...(plan.pending[done] ?? []),
  ]) {
    for (const [name, config] of Object.entries(plugins)) {
      if (!holds(rules, name, config)) found.set(name, { from, name, config });
    }
  }
  return [...found.values()];
};

/**
 * The writes that put back what is out, each plugin into the rule it came from.
 * They add to the rules as they are now. A plugin that some rule has with
 * another config cannot be written, since no two rules may have it.
 */
export const restoreWrites = (
  plan: MigrationPlan,
  done: number,
  rules: readonly GlobalRuleData[]
) => {
  const present = holders(rules);
  const out = outOfPlace(plan, done, rules).filter((p) => !present.has(p.name));
  return [...new Set(out.map((p) => p.from))].map((ruleId) => ({
    ruleId,
    plugins: {
      ...rules.find((r) => r.id === ruleId)?.plugins,
      ...Object.fromEntries(
        out.filter((p) => p.from === ruleId).map((p) => [p.name, p.config])
      ),
    } as Plugins,
  }));
};

export type MigrationIO = {
  read: () => Promise<GlobalRuleData[]>;
  /** Without plugins the rule is deleted. A quiet refusal is not announced. */
  write: (
    ruleId: string,
    plugins?: Plugins,
    quiet?: boolean
  ) => Promise<unknown>;
  /** The number of steps that are done. */
  onProgress: (done: number) => void;
};

/**
 * Puts back what is out, as much of it as the gateway takes, and gives the
 * names of the plugins that are still out.
 */
export const putBack = async (
  plan: MigrationPlan,
  done: number,
  io: Pick<MigrationIO, 'read' | 'write'>
): Promise<string[]> => {
  const writeFor = async (ruleId: string, only?: string) => {
    const rules = await io.read();
    const found = restoreWrites(plan, done, rules).find(
      (w) => w.ruleId === ruleId
    );
    if (!found) return;
    if (only === undefined) return io.write(ruleId, found.plugins);
    if (!(only in found.plugins)) return;
    return io.write(ruleId, {
      ...rules.find((r) => r.id === ruleId)?.plugins,
      [only]: found.plugins[only],
    });
  };
  for (const { ruleId, plugins } of restoreWrites(
    plan,
    done,
    await io.read()
  )) {
    try {
      await writeFor(ruleId);
    } catch {
      // one plugin may be why the rule is refused
      for (const name of Object.keys(plugins)) {
        await writeFor(ruleId, name).catch(() => undefined);
      }
    }
  }
  // what the gateway has now tells, not whether a write seemed to fail
  return outOfPlace(plan, done, await io.read()).map((p) => p.name);
};

/**
 * Whether the rules are those a record of `done` steps was made on, before or
 * after the step that may have been running. Other rules may have been added.
 */
export const fits = (
  plan: MigrationPlan,
  done: number,
  rules: readonly GlobalRuleData[]
) => {
  const now = new Map(rules.map((r) => [r.id, r.plugins ?? {}]));
  const ids = new Set([
    ...Object.keys(plan.start),
    ...plan.steps.map((s) => s.ruleId),
  ]);
  const state = new Map(Object.entries(plan.start));
  const apply = ({ ruleId, after }: MigrationStep) => {
    if (after) state.set(ruleId, after);
    else state.delete(ruleId);
  };
  const same = () =>
    [...ids].every((id) => canonical(now.get(id)) === canonical(state.get(id)));
  plan.steps.slice(0, done).forEach(apply);
  if (same()) return true;
  if (done >= plan.steps.length) return false;
  apply(plan.steps[done]);
  return same();
};

export type MigrationResult =
  | { ok: true }
  | {
      ok: false;
      /** The steps that were done when it stopped. */
      done: number;
      /** Whether nothing is left out of its rule. */
      restored: boolean;
      /** The plugins that could not be put back, when that could be told. */
      lost?: string[];
      /** The rule that is not what the plan was made from. */
      changed?: string;
      /** The rule that cannot be written as it is, so nothing was started. */
      rejected?: string;
      error?: unknown;
    };

export const errorMessage = (error: unknown): string =>
  (error as { response?: { data?: { error_msg?: string } } }).response?.data
    ?.error_msg ?? (error as Error).message;

// the gateway checks the plugins of a rule before it looks for duplicates, so
// this refusal says that the configs themselves are accepted
const isDuplicateRefusal = (error: unknown) =>
  errorMessage(error).includes('already exists in global rule');

/**
 * Runs a plan from a step on. Every step reads the rules first. When it cannot
 * go on, what is out is put back at once. Only when a record is resumed may the
 * first step be done already.
 */
export const runMigration = async (
  plan: MigrationPlan,
  from: number,
  io: MigrationIO,
  { resume = false } = {}
): Promise<MigrationResult> => {
  let done = from;
  const stop = async (reason: { changed?: string; error?: unknown }) => {
    try {
      const lost = await putBack(plan, done, io);
      return {
        ok: false as const,
        done,
        restored: !lost.length,
        lost,
        ...reason,
      };
    } catch {
      return { ok: false as const, done, restored: false, ...reason };
    }
  };

  if (!resume) {
    for (const id of plan.precheck) {
      const nothingOut = { ok: false as const, done, restored: true };
      try {
        const rule = (await io.read()).find((r) => r.id === id);
        if (canonical(rule?.plugins) !== canonical(plan.start[id])) {
          return { ...nothingOut, changed: id };
        }
        await io.write(id, plan.start[id], true);
      } catch (error) {
        if (!isDuplicateRefusal(error)) {
          return { ...nothingOut, rejected: id, error };
        }
      }
    }
  }

  try {
    io.onProgress(done);
    for (const [index, step] of plan.steps.entries()) {
      if (index < from) continue;
      const action = nextAction(step, await io.read());
      const doneBefore = resume && index === from;
      if (action === 'stop' || (action === 'skip' && !doneBefore)) {
        return await stop({ changed: step.ruleId });
      }
      if (action === 'write') await io.write(step.ruleId, step.after);
      done += 1;
      io.onProgress(done);
    }
  } catch (error) {
    return await stop({ error });
  }
  return { ok: true };
};

// names that tell it, for the plugins of the gateway and for custom ones
const PROTECTIVE_NAMES = /-auth$|-restriction$|-guard$|^authz-|^limit-|waf/;
const PROTECTIVE = new Set([
  'acl',
  'ai-aliyun-content-moderation',
  'ai-aws-content-moderation',
  'ai-rate-limiting',
  'api-breaker',
  'client-control',
  'csrf',
  'data-mask',
  'graphql-limit-count',
  'jwe-decrypt',
  'ldap-auth-advanced',
  'oas-validator',
  'opa',
  'openid-connect',
  'request-validation',
  'uri-blocker',
  'wolf-rbac',
]);

/**
 * Whether a short time without the plugin may let requests through that it
 * would have refused, or leave something unprotected.
 */
export const isProtective = (plugin: string) =>
  PROTECTIVE.has(plugin) || PROTECTIVE_NAMES.test(plugin);

export type RuleOutcome = {
  kind: 'none' | 'delete' | 'rename' | 'split';
  /** The plugins that remain, each in the rule of its name. */
  names: string[];
};

const outcomeOf = (ruleId: string, names: string[]): RuleOutcome => {
  if (names.length === 0) return { kind: 'delete', names };
  if (names.length > 1) return { kind: 'split', names };
  return { kind: names[0] === ruleId ? 'none' : 'rename', names };
};

/**
 * What can become of a rule, before anything is decided. A rule with unknown
 * plugins may be left as it is. With duplicated plugins the two ends are
 * given: every copy of this rule is kept, or none.
 */
export const ruleOutcomes = (
  ruleId: string,
  plugins: string[],
  unknown: string[],
  duplicates: string[]
): RuleOutcome[] => {
  const known = plugins.filter((name) => !unknown.includes(name));
  const found = [
    ...(unknown.length ? [{ kind: 'none' as const, names: [] }] : []),
    outcomeOf(ruleId, known),
    ...(duplicates.length
      ? [
          outcomeOf(
            ruleId,
            known.filter((n) => !duplicates.includes(n))
          ),
        ]
      : []),
  ];
  const key = (o: RuleOutcome) => `${o.kind} ${o.names.join()}`;
  return found.filter(
    (o, i) => found.findIndex((f) => key(f) === key(o)) === i
  );
};

/** What a plan removes without writing it anywhere again. */
export const deletions = (plan: MigrationPlan) => ({
  plugins: plan.dropped.map((d) => ({
    ...d,
    config: plan.start[d.ruleId][d.plugin],
  })),
  emptyRules: Object.keys(plan.start)
    .filter(
      (id) =>
        !Object.keys(plan.start[id]).length &&
        !Object.prototype.hasOwnProperty.call(plan.final, id)
    )
    .sort(),
});
