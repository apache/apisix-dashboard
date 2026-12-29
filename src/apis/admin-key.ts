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
import axios from 'axios';

import {
  API_HEADER_KEY,
  API_PREFIX,
  API_ROUTES,
  API_TIMEOUT_MS,
  PAGE_SIZE_MIN,
} from '@/config/constant';

/**
 * Asks the Admin API whether it accepts a key. It does not use the shared
 * client, whose interceptors send the stored key and report a failure to the
 * whole app.
 */
export const checkAdminKey = (adminKey: string, signal?: AbortSignal) =>
  axios.get(`${API_PREFIX}${API_ROUTES}`, {
    headers: { [API_HEADER_KEY]: adminKey },
    params: { page: 1, page_size: PAGE_SIZE_MIN },
    timeout: API_TIMEOUT_MS,
    signal,
  });
