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
  groupNodes,
  newNode,
  nodeCellError,
  setNodeCell,
  toNodeList,
} from './nodes-rows';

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

describe('groupNodes', () => {
  const nodes = [
    { host: 'a.test', weight: 1 },
    { host: 'b.test', weight: 1, priority: 10 },
    { host: 'c.test', weight: 1, priority: 0 },
  ];

  it('groups by priority, the highest first, keeping the places', () => {
    expect(
      groupNodes(nodes, '').map((g) => [g.priority, g.items.map((i) => i.index)])
    ).toEqual([
      [10, [1]],
      [0, [0, 2]],
    ]);
  });

  it('keeps the nodes whose host has the searched text', () => {
    expect(groupNodes(nodes, ' C.T ')[0].items[0].index).toBe(2);
    expect(groupNodes(nodes, 'none')).toEqual([]);
  });
});

describe('nodeCellError', () => {
  it('refuses a node without a host and accepts one without a port', () => {
    expect(nodeCellError({ host: '', weight: 1 }, 'host')).toBeDefined();
    expect(nodeCellError({ host: 'a.test', weight: 1 }, 'port')).toBeUndefined();
  });
});
