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

const Credential = z
  .object({
    plugins: APISIXPlugins.Plugins.optional(),
  })
  .extend(APISIXCommon.Info.shape)
  .extend(APISIXCommon.Basic.omit({ name: true }).shape);

const ConsumerCredentials = z.array(Credential);

export const APISIXCredentials = {
  Credential,
  CredentialPut: Credential.omit({
    create_time: true,
    update_time: true,
  }),
  ConsumerCredentials,
};
