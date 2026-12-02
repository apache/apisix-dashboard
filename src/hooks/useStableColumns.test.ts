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

import { describe as describeColumn } from './useStableColumns';

type Column = Parameters<typeof describeColumn>[0];
const col = (extra: Record<string, unknown>) => extra as unknown as Column;

describe('describe (the cache key of a column)', () => {
  it('ignores the functions of a column', () => {
    const a = col({ id: 'name', cell: () => 'a', header: () => 'h' });
    const b = col({ id: 'name', cell: () => 'b', header: () => 'h' });
    expect(describeColumn(a)).toBe(describeColumn(b));
  });

  it('changes with the id, a text header and the class of the cells', () => {
    const base = col({ id: 'name', header: 'Name' });
    expect(describeColumn(base)).not.toBe(
      describeColumn(col({ id: 'id', header: 'Name' }))
    );
    expect(describeColumn(base)).not.toBe(
      describeColumn(col({ id: 'name', header: 'Other' }))
    );
    expect(describeColumn(base)).not.toBe(
      describeColumn(col({ id: 'name', header: 'Name', meta: { className: 'w-20' } }))
    );
  });
});
