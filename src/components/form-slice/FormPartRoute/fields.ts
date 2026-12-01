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
/** Binds every field of the route part to the field of the same name. */
export const routeFields = {
  name: 'name',
  desc: 'desc',
  labels: 'labels',
  status: 'status',
  priority: 'priority',
  methods: 'methods',
  enable_websocket: 'enable_websocket',
  uri: 'uri',
  uris: 'uris',
  host: 'host',
  hosts: 'hosts',
  remote_addr: 'remote_addr',
  remote_addrs: 'remote_addrs',
  vars: 'vars',
  filter_func: 'filter_func',
  service_id: 'service_id',
  timeout: 'timeout',
  upstream_id: 'upstream_id',
  upstream: 'upstream',
  plugin_config_id: 'plugin_config_id',
  plugins: 'plugins',
} as const;

