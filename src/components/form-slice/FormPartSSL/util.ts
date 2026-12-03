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
import type { z } from 'zod';

import type { SSLPostSchema, SSLPutSchema } from './schema';

/**
 * The values of the form. The certificate and key lists are always arrays in
 * the form, which the stored resource may not have.
 */
export type SSLFormValues = Omit<z.input<typeof SSLPostSchema>, 'certs' | 'keys'> & {
  certs: string[];
  keys: string[];
};

/** The values of the detail form, which also hold the id and the timestamps. */
export type SSLDetailFormValues = Omit<
  z.input<typeof SSLPutSchema>,
  'certs' | 'keys'
> & {
  certs: string[];
  keys: string[];
};

/**
 * The mTLS client block is only sent while its switch is on. The fields of a
 * block that is switched off keep their values in the form, so it is removed
 * here, on the raw values and before the schema parses them.
 */
export const produceRmDisabledClient = produce(
  (draft: {
    __clientEnabled?: boolean;
    client?: unknown;
    snis?: string[];
  }) => {
    if (!draft.__clientEnabled) delete draft.client;
    // the gateway refuses an empty list
    if (draft.snis?.length === 0) delete draft.snis;
  }
);
