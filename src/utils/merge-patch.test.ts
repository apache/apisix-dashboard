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

import { mergePatch } from './merge-patch';

describe('mergePatch', () => {
  it('sends nothing when nothing differs', () => {
    expect(
      mergePatch({ a: [1], b: { c: 'x' } }, { a: [1], b: { c: 'x' } })
    ).toBe(undefined);
  });

  it('sends null for what is gone, at any depth', () => {
    expect(
      mergePatch(
        { name: 'a', desc: 'd', labels: { k1: 'v', k2: 'v' } },
        { name: 'a', labels: { k1: 'v' } }
      )
    ).toEqual({ desc: null, labels: { k2: null } });
  });

  it('sends a list whole and a new object as it is', () => {
    expect(
      mergePatch(
        { hosts: ['a', 'b'] },
        { hosts: ['b'], upstream: { type: 'x' } }
      )
    ).toEqual({ hosts: ['b'], upstream: { type: 'x' } });
  });

  it('swaps an inline upstream for a reference', () => {
    expect(
      mergePatch({ upstream: { type: 'x' } }, { upstream_id: '1' })
    ).toEqual({
      upstream: null,
      upstream_id: '1',
    });
  });
});
