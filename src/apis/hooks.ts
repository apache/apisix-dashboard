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
import { queryOptions } from '@tanstack/react-query';
import type { AxiosInstance } from 'axios';

import { getRouteListReq, getRouteReq } from '@/apis/routes';
import { getUpstreamListReq, getUpstreamReq } from '@/apis/upstreams';
import { req } from '@/config/req';
import type {
  APISIXDetailResponse,
  APISIXListResponse,
} from '@/types/schema/apisix/type';
import { type PageSearchType } from '@/types/schema/pageSearch';

import {
  getConsumerGroupListReq,
  getConsumerGroupReq,
} from './consumer_groups';
import { getConsumerListReq, getConsumerReq } from './consumers';
import { getCredentialListReq, getCredentialReq } from './credentials';
import { getGlobalRuleListReq, getGlobalRuleReq } from './global_rules';
import { getPluginConfigListReq, getPluginConfigReq } from './plugin_configs';
import { getProtoListReq, getProtoReq } from './protos';
import { getSecretListReq, getSecretReq } from './secrets';
import { getServiceListReq, getServiceReq } from './services';
import { getSSLListReq, getSSLReq } from './ssls';
import { getStreamRouteListReq, getStreamRouteReq } from './stream_routes';

const genDetailQueryOptions =
  <T extends unknown[], R>(
    key: string,
    getDetailReq: (
      req: AxiosInstance,
      ...args: T
    ) => Promise<APISIXDetailResponse<R>>
  ) =>
  (...args: T) => {
    return queryOptions({
      queryKey: [key, ...args],
      queryFn: () => getDetailReq(req, ...args),
    });
  };
/** simple factory func for list query options which support extends PageSearchType */
const genListQueryOptions =
  <P extends PageSearchType, R>(
    key: string,
    listReq: (req: AxiosInstance, props: P) => Promise<APISIXListResponse<R>>
  ) =>
  (props: P) => {
    return queryOptions({
      queryKey: [key, props],
      queryFn: () => listReq(req, props),
    });
  };

export const getUpstreamQueryOptions = genDetailQueryOptions(
  'upstream',
  getUpstreamReq
);
export const getUpstreamListQueryOptions = genListQueryOptions(
  'upstreams',
  getUpstreamListReq
);

export const getRouteQueryOptions = genDetailQueryOptions('route', getRouteReq);
export const getRouteListQueryOptions = genListQueryOptions(
  'routes',
  getRouteListReq
);

export const getConsumerGroupQueryOptions = genDetailQueryOptions(
  'consumer_group',
  getConsumerGroupReq
);
export const getConsumerGroupListQueryOptions = genListQueryOptions(
  'consumer_groups',
  getConsumerGroupListReq
);

export const getStreamRouteQueryOptions = genDetailQueryOptions(
  'stream_route',
  getStreamRouteReq
);
export const getStreamRouteListQueryOptions = genListQueryOptions(
  'stream_routes',
  getStreamRouteListReq
);

export const getServiceQueryOptions = genDetailQueryOptions(
  'service',
  getServiceReq
);
export const getServiceListQueryOptions = genListQueryOptions(
  'services',
  getServiceListReq
);

export const getGlobalRuleQueryOptions = genDetailQueryOptions(
  'global_rule',
  getGlobalRuleReq
);
export const getGlobalRuleListQueryOptions = genListQueryOptions(
  'global_rules',
  getGlobalRuleListReq
);

export const getPluginConfigQueryOptions = genDetailQueryOptions(
  'plugin_config',
  getPluginConfigReq
);
export const getPluginConfigListQueryOptions = genListQueryOptions(
  'plugin_configs',
  getPluginConfigListReq
);

export const getSSLQueryOptions = genDetailQueryOptions('ssl', getSSLReq);
export const getSSLListQueryOptions = genListQueryOptions('ssls', getSSLListReq);

export const getConsumerQueryOptions = genDetailQueryOptions(
  'consumer',
  getConsumerReq
);
export const getConsumerListQueryOptions = genListQueryOptions(
  'consumers',
  getConsumerListReq
);

export const getCredentialQueryOptions = genDetailQueryOptions(
  'credential',
  getCredentialReq
);
export const getCredentialListQueryOptions = (
  username: string,
  params: Pick<PageSearchType, 'name' | 'label'> = {}
) => {
  return queryOptions({
    queryKey: ['credentials', username, params],
    queryFn: () => getCredentialListReq(req, { username, ...params }),
  });
};

export const getProtoQueryOptions = genDetailQueryOptions('proto', getProtoReq);
export const getProtoListQueryOptions = genListQueryOptions('protos', getProtoListReq);

export const getSecretQueryOptions = genDetailQueryOptions(
  'secret',
  getSecretReq
);
export const getSecretListQueryOptions = genListQueryOptions(
  'secrets',
  getSecretListReq
);
