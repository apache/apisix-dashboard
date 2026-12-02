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

import {
  buildCards,
  type GlobalRuleData,
  isDisabled,
  planRemove,
  planSave,
  serverRefusesDuplicates,
  setDisabled,
} from './global-rules';

const KNOWN = new Set(['cors', 'gzip', 'request-id']);
const rules = (map: Record<string, string[]>): GlobalRuleData[] =>
  Object.entries(map).map(([id, names]) => ({
    id,
    plugins: Object.fromEntries(names.map((name) => [name, { at: id }])),
  }));
const shown = (map: Record<string, string[]>) =>
  buildCards(rules(map), KNOWN).map((c) => [c.plugin, c.ruleId, c.issues]);

describe('buildCards', () => {
  it('finds nothing wrong with one plugin in the rule named after it', () => {
    expect(shown({ gzip: ['gzip'], cors: ['cors'] })).toEqual([
      ['cors', 'cors', []],
      ['gzip', 'gzip', []],
    ]);
  });

  it('marks a rule of another name and a rule of several plugins', () => {
    expect(
      shown({ a: ['gzip'], 'request-id': ['request-id', 'cors'] })
    ).toEqual([
      ['cors', 'request-id', ['shared']],
      ['gzip', 'a', ['renamed']],
      ['request-id', 'request-id', ['shared']],
    ]);
  });

  it('marks every copy of a plugin that two rules have', () => {
    expect(shown({ gzip: ['gzip'], b: ['gzip'] })).toEqual([
      ['gzip', 'b', ['duplicate', 'renamed']],
      ['gzip', 'gzip', ['duplicate']],
    ]);
  });

  it('marks an unknown plugin and names it on its neighbours', () => {
    const cards = buildCards(rules({ a: ['gzip', 'gone'] }), KNOWN);
    expect(cards.map((c) => [c.plugin, c.issues, c.blockedBy])).toEqual([
      ['gone', ['unavailable', 'shared'], []],
      ['gzip', ['shared'], ['gone']],
    ]);
  });

  it('shows a rule without a plugin last', () => {
    expect(shown({ empty: [], gzip: ['gzip'] })).toEqual([
      ['gzip', 'gzip', []],
      [undefined, 'empty', ['empty']],
    ]);
  });
});

describe('planRemove', () => {
  it('deletes the rule with its last plugin', () => {
    expect(planRemove(rules({ a: ['gzip'] }), KNOWN, 'a', 'gzip')).toEqual({
      steps: [{ op: 'delete', ruleId: 'a' }],
      dropped: [],
    });
  });

  it('writes the other plugins back, without those the server refuses', () => {
    expect(
      planRemove(rules({ a: ['gzip', 'cors', 'gone'] }), KNOWN, 'a', 'gzip')
    ).toEqual({
      steps: [{ op: 'put', ruleId: 'a', plugins: { cors: { at: 'a' } } }],
      dropped: [{ ruleId: 'a', plugin: 'gone' }],
    });
  });
});

describe('planSave', () => {
  it('changes one plugin and keeps the others as they are', () => {
    expect(
      planSave(rules({ a: ['gzip', 'cors'] }), KNOWN, 'a', 'gzip', { v: 1 })
    ).toEqual({
      steps: [
        {
          op: 'put',
          ruleId: 'a',
          plugins: { gzip: { v: 1 }, cors: { at: 'a' } },
        },
      ],
      dropped: [],
      copies: [],
      clash: [],
    });
  });

  it('removes the other copies before it writes the one that is kept', () => {
    const plan = planSave(
      rules({ a: ['gzip'], b: ['gzip', 'cors'], c: ['gzip'] }),
      KNOWN,
      'c',
      'gzip',
      { v: 1 }
    );
    expect(plan?.copies).toEqual(['a', 'b']);
    expect(plan?.steps).toEqual([
      { op: 'delete', ruleId: 'a' },
      { op: 'put', ruleId: 'b', plugins: { cors: { at: 'b' } } },
      { op: 'put', ruleId: 'c', plugins: { gzip: { v: 1 } } },
    ]);
  });

  it('names the other duplicates that would make a write fail', () => {
    // both rules have gzip and cors, so neither can be written with cors
    const plan = planSave(
      rules({ a: ['gzip', 'cors'], b: ['gzip', 'cors'] }),
      KNOWN,
      'a',
      'gzip',
      {}
    );
    expect(plan?.clash).toEqual(['cors']);
  });

  it('names the unknown plugins that saving would drop', () => {
    expect(
      planSave(rules({ a: ['gzip', 'gone'] }), KNOWN, 'a', 'gzip', {})?.dropped
    ).toEqual([{ ruleId: 'a', plugin: 'gone' }]);
  });

  it('gives nothing when the rule no longer has the plugin', () => {
    expect(planSave(rules({ a: ['cors'] }), KNOWN, 'a', 'gzip', {})).toBeNull();
  });
});

describe('setDisabled', () => {
  it('writes and takes away the flag, keeping the rest of _meta', () => {
    const on = { v: 1, _meta: { priority: 5 } };
    const off = setDisabled(on, true);
    expect(off).toEqual({ v: 1, _meta: { priority: 5, disable: true } });
    expect(isDisabled(off)).toBe(true);
    expect(setDisabled(off, false)).toEqual(on);
    expect(setDisabled(setDisabled({ v: 1 }, true), false)).toEqual({ v: 1 });
  });
});

describe('serverRefusesDuplicates', () => {
  it.each([
    ['APISIX/3.15.0', true],
    ['APISIX/3.21.0', true],
    ['APISIX/4.0.0', true],
    ['APISIX/3.14.1', false],
    ['APISIX/2.15.0', false],
    ['APISIX', undefined],
    ['nginx', undefined],
    [undefined, undefined],
  ])('reads %s', (server, expected) => {
    expect(serverRefusesDuplicates(server)).toBe(expected);
  });
});
