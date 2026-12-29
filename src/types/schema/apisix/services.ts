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
import { z } from 'zod';

import { APISIXCommon } from './common';
import { APISIXPlugins } from './plugins';
import { APISIXUpstreams } from './upstreams';

const Service = z
  .object({
    plugins: APISIXPlugins.Plugins.optional(),
    upstream: APISIXUpstreams.Upstream.omit({ id: true }).optional(),
    upstream_id: APISIXCommon.RefId.optional(),
    script: z.string().optional(),
    enable_websocket: z.boolean().optional(),
    hosts: z.array(z.string()).optional(),
  })
  .extend(APISIXCommon.Basic.shape)
  .extend(APISIXCommon.Info.shape);

export const APISIXServices = {
  Service,
  ServicePost: Service.omit({
    id: true,
    create_time: true,
    update_time: true,
  }),
  ServicePut: Service.omit({
    create_time: true,
    update_time: true,
  }),
};
