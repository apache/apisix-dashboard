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
import { produce } from 'immer';

import { produceRmEmptyUpstreamFields } from '@/components/form-slice/FormPartUpstream/util';
import { produceRmUpstreamWhenHas } from '@/utils/form-producer';
import { pipeProduce } from '@/utils/producer';

import type { RoutePostType, RoutePutType } from './schema';

export const produceVarsToForm = produce((draft: RoutePostType) => {
  if (draft.vars && Array.isArray(draft.vars)) {
    draft.vars = JSON.stringify(draft.vars);
  }
}) as (draft: RoutePostType) => RoutePutType;

export const produceVarsToAPI = produce((draft: RoutePostType) => {
  if (typeof draft.vars !== 'string') return;
  // Blank text means no expressions, which the schema accepts.
  if (draft.vars.trim().length === 0) {
    delete draft.vars;
    return;
  }
  (draft as RoutePostType & { vars: unknown }).vars = JSON.parse(draft.vars);
}) as (draft: RoutePostType) => Omit<RoutePostType, 'vars'> & { vars?: unknown[] };

const SINGLE_AND_LIST = [
  ['uri', 'uris'],
  ['host', 'hosts'],
  ['remote_addr', 'remote_addrs'],
] as const;

type ListKeys = (typeof SINGLE_AND_LIST)[number][number];
type WithLists = Partial<Record<ListKeys, string | string[]>>;

/**
 * The form only has the lists. The gateway allows a single value or a list,
 * never both, so a stored single value is shown in the list and saved as one.
 */
export const produceSingleToLists = produce((draft: WithLists) => {
  for (const [single, list] of SINGLE_AND_LIST) {
    const value = draft[single] as string | undefined;
    delete draft[single];
    if (value) {
      draft[list] = [...new Set([value, ...((draft[list] as string[]) ?? [])])];
    }
  }
}) as <T extends object>(draft: T) => T;

/** The gateway refuses an empty list. */
const produceRmEmptyLists = produce((draft: WithLists) => {
  for (const [, list] of SINGLE_AND_LIST) {
    if (draft[list]?.length === 0) delete draft[list];
  }
}) as (draft: RoutePostType) => RoutePostType;

export const produceRoute = pipeProduce(
  produceRmEmptyLists,
  produceRmUpstreamWhenHas('service_id', 'upstream_id'),
  produceRmEmptyUpstreamFields,
  produceVarsToAPI
);
