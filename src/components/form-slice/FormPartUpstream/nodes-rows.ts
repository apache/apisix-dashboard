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
import { isNil } from 'rambdax';

import { APISIX, type APISIXType } from '@/types/schema/apisix';

import { objToUpstreamNodes } from './nodes-conversion';

export type UpstreamNode = APISIXType['UpstreamNode'];

/** The nodes as a list, whichever form they are stored in. */
export const toNodeList = (
  value: APISIXType['UpstreamNodeListOrObj'] | undefined | null
): UpstreamNode[] => {
  if (isNil(value)) return [];
  if (Array.isArray(value)) return value;
  return objToUpstreamNodes(value);
};

/** A node that was just added: the values the form has always started with. */
export const newNode = (): UpstreamNode => ({
  host: '',
  port: 80,
  weight: 1,
  priority: 0,
});

/**
 * Sets one cell. An empty `port` or `priority` removes the key, so that a
 * node without a port stays without a port, and nothing is invented for it.
 */
export const setNodeCell = (
  node: UpstreamNode,
  key: keyof UpstreamNode,
  value: string | number | undefined
): UpstreamNode => {
  const next = { ...node };
  if (value === undefined || value === '') {
    if (key === 'host') next.host = '';
    else delete next[key];
  } else {
    Object.assign(next, { [key]: value });
  }
  return next;
};

export const nodeCells = ['host', 'port', 'weight', 'priority'] as const;
export type NodeCell = (typeof nodeCells)[number];

export const nodeCellError = (node: UpstreamNode, cell: NodeCell) => {
  const result = APISIX.UpstreamNode.shape[cell].safeParse(node[cell]);
  return result.success ? undefined : result.error.issues[0].message;
};

/**
 * The nodes whose host has the searched text, by priority, the highest first.
 * A node without a priority has 0. Each keeps its place in the whole list.
 */
export const groupNodes = (nodes: UpstreamNode[], search: string) => {
  const text = search.trim().toLowerCase();
  const groups = new Map<number, { node: UpstreamNode; index: number }[]>();
  nodes.forEach((node, index) => {
    if (!node.host.toLowerCase().includes(text)) return;
    const priority = node.priority ?? 0;
    groups.set(priority, [...(groups.get(priority) ?? []), { node, index }]);
  });
  return [...groups]
    .sort(([a], [b]) => b - a)
    .map(([priority, items]) => ({ priority, items }));
};
