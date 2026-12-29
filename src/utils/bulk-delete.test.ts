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

import { deleteEach } from './bulk-delete';

const refusal = (status: number, error_msg?: string) =>
  Object.assign(new Error(`status ${status}`), {
    response: { status, data: error_msg ? { error_msg } : {} },
  });
const items = ['a', 'b', 'c'].map((name) => ({ name, api: `/x/${name}` }));

describe('deleteEach', () => {
  it('deletes one after the other', async () => {
    const calls: string[] = [];
    let running = 0;
    const result = await deleteEach(items, async (api) => {
      expect((running += 1)).toBe(1);
      await Promise.resolve();
      running -= 1;
      calls.push(api);
    });
    expect(calls).toEqual(['/x/a', '/x/b', '/x/c']);
    expect(result).toEqual({ deleted: ['a', 'b', 'c'], failed: [] });
  });

  it('goes on after a refusal and keeps its reason', async () => {
    const result = await deleteEach(items, async (api) => {
      if (api === '/x/a') throw refusal(400, 'route r1 is still using it');
      if (api === '/x/b') throw new Error('timeout');
    });
    expect(result).toEqual({
      deleted: ['c'],
      failed: [
        { name: 'a', reason: 'route r1 is still using it' },
        { name: 'b', reason: 'timeout' },
      ],
    });
  });

  it('counts a resource that is gone as deleted', async () => {
    const result = await deleteEach(items.slice(0, 1), async () => {
      throw refusal(404, 'Key not found');
    });
    expect(result).toEqual({ deleted: ['a'], failed: [] });
  });
});
