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

import { APISIX } from '@/types/schema/apisix';

// We don't omit id now, as we need it for detail view
export const FormPartUpstreamSchema = APISIX.Upstream.extend({
  __checksEnabled: z.boolean().default(false),
  __checksPassiveEnabled: z.boolean().default(false),
});

export type FormPartUpstreamType = z.infer<typeof FormPartUpstreamSchema>;

/**
 * The values of the upstream fields as the form holds them. The id is only
 * there for a stored upstream. The timestamps are not part of the schema, the
 * form keeps them to show them.
 */
export type UpstreamFormValues = Omit<
  z.input<typeof FormPartUpstreamSchema>,
  'id'
> & {
  id?: string | number;
  create_time?: number;
  update_time?: number;
};
