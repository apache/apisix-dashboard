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
// The static "add" page wins over a dynamic segment, ignoring case.
// "~" is outside the APISIX ID and username alphabets. Use it only in
// the dashboard URL, keeping the exact spelling for Admin API requests.
export function resourceParams<K extends 'id' | 'username' | 'routeId'>(
  key: K
) {
  type Params = Record<K, string>;
  const param = (value: string) => ({ [key]: value }) as Params;

  return {
    parse(raw: Params) {
      const value = raw[key];
      return param(/^~add$/i.test(value) ? value.slice(1) : value);
    },
    stringify(params: Params) {
      const value = params[key];
      return param(/^add$/i.test(value) ? '~' + value : value);
    },
  };
}
