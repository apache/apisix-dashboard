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

import type { AxiosInstance } from 'axios';

import { API_CREDENTIALS, SKIP_INTERCEPTOR_HEADER } from '@/config/constant';
import type { APISIXType } from '@/types/schema/apisix';
import type { APISIXListResponse } from '@/types/schema/apisix/type';
import type { PageSearchType } from '@/types/schema/pageSearch';

export type WithUsername = Pick<APISIXType['Consumer'], 'username'>;

export const getCredentialListReq = (
  req: AxiosInstance,
  { username, ...params }: WithUsername & Pick<PageSearchType, 'name' | 'label'>
) =>
  req
    .get<unknown, APISIXType['RespCredentialList']>(
      API_CREDENTIALS(username),
      {
        headers: {
          [SKIP_INTERCEPTOR_HEADER]: ['404'],
        },
        params,
      }
    )
    .then((v) => v.data)
    .catch((e) => {
      // Both "404 (credentials never created)" and "no response at all
      // (network abort / timeout / CORS preflight failure)" are treated as
      // an empty list so the consumer detail page stays usable. Letting
      // the original bug pattern through (`e.response.status` on an
      // undefined response) crashed the whole consumer detail view into
      // the app-level error boundary.
      if (!e?.response || e.response.status === 404) {
        const res: APISIXListResponse<APISIXType['Credential']> = {
          total: 0,
          list: [],
        };
        return res;
      }
      throw e;
    });

export const getCredentialReq = (req: AxiosInstance, username: string, id: string) =>
  req
    .get<unknown, APISIXType['RespCredentialDetail']>(
      `${API_CREDENTIALS(username)}/${id}`
    )
    .then((v) => v.data);

export const putCredentialReq = (
  req: AxiosInstance,
  data: APISIXType['CredentialPut'] & WithUsername
) => {
  const { username, id, ...rest } = data;
  return req.put<
    APISIXType['CredentialPut'],
    APISIXType['RespCredentialDetail']
  >(`${API_CREDENTIALS(username)}/${id}`, rest);
};
