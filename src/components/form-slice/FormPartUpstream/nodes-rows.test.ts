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

import { newNode, setNodeCell, toNodeList } from './nodes-rows';

describe('toNodeList', () => {
  it('treats a missing value as no nodes', () => {
    expect(toNodeList(undefined)).toEqual([]);
    expect(toNodeList(null)).toEqual([]);
  });

  it('keeps a list as it is', () => {
    const list = [{ host: 'a', weight: 1 }];
    expect(toNodeList(list)).toBe(list);
  });

  it('converts the object form without inventing a port', () => {
    expect(toNodeList({ 'a.test': 2, 'b.test:81': 3 })).toEqual([
      { host: 'a.test', weight: 2 },
      { host: 'b.test', port: 81, weight: 3 },
    ]);
  });
});

describe('setNodeCell', () => {
  it('removes an emptied port instead of storing a placeholder', () => {
    expect(setNodeCell(newNode(), 'port', undefined)).toEqual({
      host: '',
      weight: 1,
      priority: 0,
    });
  });

  it('does not touch the original node', () => {
    const node = newNode();
    setNodeCell(node, 'port', 8080);
    expect(node.port).toBe(80);
  });

  it('sets a value', () => {
    expect(setNodeCell(newNode(), 'host', 'a.test').host).toBe('a.test');
    expect(setNodeCell(newNode(), 'weight', 5).weight).toBe(5);
  });
});
