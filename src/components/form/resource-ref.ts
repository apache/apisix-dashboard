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
import {
  getConsumerGroupListQueryOptions,
  getConsumerGroupQueryOptions,
  getPluginConfigListQueryOptions,
  getPluginConfigQueryOptions,
  getServiceListQueryOptions,
  getServiceQueryOptions,
  getSSLListQueryOptions,
  getSSLQueryOptions,
  getStreamRouteListQueryOptions,
  getStreamRouteQueryOptions,
  getUpstreamListQueryOptions,
  getUpstreamQueryOptions,
} from '@/apis/hooks';
import type { FileRoutesByTo } from '@/routeTree.gen';

/** What a choice can be told apart by. Every field but the id is optional. */
export type RefValue = {
  id: string;
  name?: string;
  snis?: string[];
  sni?: string;
  type?: string;
  server_addr?: string;
  server_port?: number;
};

/**
 * The referenceable resources. The `satisfies` checks the route strings
 * against the generated route tree; it does NOT check that each entry's
 * factory belongs to its key, because every factory satisfies the erased
 * `(id: string) => unknown` slot. `resource-ref.test.ts` covers that pairing.
 *
 * The cast keeps the one unavoidable widening here instead of at every
 * call site: TanStack's `queryOptions()` types `queryFn` as optional and
 * as taking a query context, which no shared signature can express.
 */
export const REFS = {
  upstreams: {
    add: '/upstreams/add',
    getListQueryOptions: getUpstreamListQueryOptions,
    getQueryOptions: getUpstreamQueryOptions,
  },
  services: {
    add: '/services/add',
    getListQueryOptions: getServiceListQueryOptions,
    getQueryOptions: getServiceQueryOptions,
  },
  pluginConfigs: {
    add: '/plugin_configs/add',
    getListQueryOptions: getPluginConfigListQueryOptions,
    getQueryOptions: getPluginConfigQueryOptions,
  },
  consumerGroups: {
    add: '/consumer_groups/add',
    getListQueryOptions: getConsumerGroupListQueryOptions,
    getQueryOptions: getConsumerGroupQueryOptions,
  },
  ssls: {
    add: '/ssls/add',
    getListQueryOptions: getSSLListQueryOptions,
    getQueryOptions: getSSLQueryOptions,
  },
  streamRoutes: {
    add: '/stream_routes/add',
    getListQueryOptions: getStreamRouteListQueryOptions,
    getQueryOptions: getStreamRouteQueryOptions,
  },
} satisfies Record<
  string,
  {
    add: keyof FileRoutesByTo;
    getListQueryOptions: unknown;
    getQueryOptions: (id: string) => unknown;
  }
> as unknown as Record<
  | 'upstreams'
  | 'services'
  | 'pluginConfigs'
  | 'consumerGroups'
  | 'ssls'
  | 'streamRoutes',
  {
    add: keyof FileRoutesByTo;
    getListQueryOptions: (params: { page: number; page_size: number }) => {
      queryKey: readonly unknown[];
      queryFn: () => Promise<{ list: { value: RefValue }[]; total: number }>;
    };
    getQueryOptions: (id: string) => {
      queryKey: readonly unknown[];
      queryFn: () => Promise<{ value: RefValue }>;
    };
  }
>;

export type ResourceRefTarget = keyof typeof REFS;

/** The name of a choice and the line below it. */
export const describeRef = (value: RefValue) => {
  const snis = value.snis?.join(', ') || value.sni;
  const address = [value.server_addr, value.server_port]
    .filter(Boolean)
    .join(':');
  const title = value.name || snis || address || value.id;
  const detail = [value.type, title === value.id ? '' : value.id]
    .filter(Boolean)
    .join(' · ');
  return { title, detail };
};
