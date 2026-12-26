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

import { resourceParams } from './resource-params';

describe('resource path parameters', () => {
  const ids = resourceParams('id');

  it.each(['add', 'AdD', 'ADD'])('escapes %s and preserves its case', (id) => {
    const encoded = ids.stringify({ id });
    expect(encoded).toEqual({ id: '~' + id });
    expect(ids.parse(encoded)).toEqual({ id });
  });

  it.each(['123', 'address', 'add-payment', 'prod.add', 'my_add'])(
    'leaves %s unchanged',
    (id) => {
      expect(ids.stringify({ id })).toEqual({ id });
      expect(ids.parse({ id })).toEqual({ id });
    }
  );

  it('does not overwrite a parent parameter when formatting nested links', () => {
    const parent = resourceParams('username');
    const child = resourceParams('id');
    const params = { username: 'add', id: 'ADD' };
    expect(parent.stringify(params)).toEqual({ username: '~add' });
    expect(child.stringify(params)).toEqual({ id: '~ADD' });
    expect(resourceParams('routeId').parse({ routeId: '~AdD' })).toEqual({
      routeId: 'AdD',
    });
  });
});
