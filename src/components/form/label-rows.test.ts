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

import { APISIXCommon } from '@/types/schema/apisix/common';

import { labelRowErrors, labelsFromRows, rowsFromLabels } from './label-rows';

describe('label rows', () => {
  it('keeps a stored label as it is, colons included', () => {
    const labels = { 'a:b': 'c', time: '10:00' };
    expect(labelsFromRows(rowsFromLabels(labels))).toEqual(labels);
  });

  it('says which row is not complete or repeats a key', () => {
    expect(
      labelRowErrors([
        { key: 'a', value: '1' },
        { key: 'b', value: '' },
        { key: 'a', value: '2' },
      ])
    ).toEqual([undefined, 'errorRequired', 'errorDuplicate']);
  });

  it('gives labels that the schema refuses while a row is wrong', () => {
    const labels = labelsFromRows([{ key: '', value: '' }]);
    expect(APISIXCommon.Labels.safeParse(labels).success).toBe(false);
    expect(APISIXCommon.Labels.safeParse({ a: '1' }).success).toBe(true);
  });
});
