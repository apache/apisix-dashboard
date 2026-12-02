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
/** Binds every field of the SSL part to the field of the same name. */
export const sslFields = {
  name: 'name',
  desc: 'desc',
  labels: 'labels',
  status: 'status',
  type: 'type',
  ssl_protocols: 'ssl_protocols',
  sni: 'sni',
  snis: 'snis',
  cert: 'cert',
  key: 'key',
  certs: 'certs',
  keys: 'keys',
  __clientEnabled: '__clientEnabled',
  client: 'client',
} as const;
