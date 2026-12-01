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
import { HttpStatusCode, isAxiosError } from 'axios';

import {
  getConsumerGroupQueryOptions,
  getPluginConfigQueryOptions,
  getServiceQueryOptions,
  getUpstreamQueryOptions,
} from '@/apis/hooks';
import type { FileRoutesByTo } from '@/routeTree.gen';

/**
 * A 404 means the referenced resource does not exist; anything else means
 * we could not ask. #3458 introduces a shared `isNotFoundError` in
 * `@/utils/error` and makes "a read 404 is neither retried nor toasted"
 * the global rule. Once it has merged, this predicate collapses into that
 * import and the local `retry` below can go away entirely; the red
 * `Key not found` toast a dangling reference still pops today goes with it.
 */
export const isNotFound = (error: unknown) =>
  isAxiosError(error) && error.response?.status === HttpStatusCode.NotFound;

/** The four referenced resources all carry an optional `name`. */
type RefDetail = { value?: { name?: string } };

/**
 * The referenceable resources. The `satisfies` checks the route strings
 * against the generated route tree; it does NOT check that each entry's
 * factory belongs to its key, because every factory satisfies the erased
 * `(id: string) => unknown` slot. `ResourceRef.test.ts` covers that pairing.
 *
 * The cast keeps the one unavoidable widening here instead of at every
 * call site: TanStack's `queryOptions()` types `queryFn` as optional and
 * as taking a query context, which no shared signature can express.
 */
export const REFS = {
  upstreams: {
    to: '/upstreams/detail/$id',
    getQueryOptions: getUpstreamQueryOptions,
  },
  services: {
    to: '/services/detail/$id',
    getQueryOptions: getServiceQueryOptions,
  },
  pluginConfigs: {
    to: '/plugin_configs/detail/$id',
    getQueryOptions: getPluginConfigQueryOptions,
  },
  consumerGroups: {
    to: '/consumer_groups/detail/$id',
    getQueryOptions: getConsumerGroupQueryOptions,
  },
} satisfies Record<
  string,
  { to: keyof FileRoutesByTo; getQueryOptions: (id: string) => unknown }
> as unknown as Record<
  'upstreams' | 'services' | 'pluginConfigs' | 'consumerGroups',
  {
    to: keyof FileRoutesByTo;
    getQueryOptions: (id: string) => {
      queryKey: readonly unknown[];
      queryFn: () => Promise<RefDetail>;
    };
  }
>;

export type ResourceRefTarget = keyof typeof REFS;
