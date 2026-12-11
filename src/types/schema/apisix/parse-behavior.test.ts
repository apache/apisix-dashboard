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
import { describe, expect, it } from 'vitest';

import {
  RoutePostSchema,
  RoutePutSchema,
} from '@/components/form-slice/FormPartRoute/schema';
import {
  SSLPostSchema,
  SSLPutSchema,
} from '@/components/form-slice/FormPartSSL/schema';
import { FormPartUpstreamSchema } from '@/components/form-slice/FormPartUpstream/schema';

import { APISIX } from '.';
import { StreamRoutePostSchema } from './stream_routes';

// Submit handlers send what `parse` returns, so a key that a schema adds,
// drops or rewrites changes the request body.

const stored = { id: '1', create_time: 1, update_time: 2 };
const plugins = { p: { a: {}, b: [], c: '', d: null } };

const unchanged = [
  ['RoutePost', RoutePostSchema, { uri: '/a', plugins }],
  ['RoutePut', RoutePutSchema, { ...stored, uri: '/a', plugins }],
  ['SSLPost', SSLPostSchema, { snis: ['a'], client: { ca: 'x' } }],
  ['SSLPut', SSLPutSchema, { ...stored, client: { ca: 'x' } }],
  ['StreamRoutePost', StreamRoutePostSchema, { server_port: 9100 }],
  ['StreamRoute', APISIX.StreamRoute, { ...stored, upstream: {} }],
  ['Service', APISIX.Service, { ...stored, upstream: { nodes: { 'a:80': 1 } } }],
  ['ConsumerPut', APISIX.ConsumerPut, { username: 'a', plugins }],
  ['ConsumerGroupPut', APISIX.ConsumerGroupPut, { id: '1', plugins }],
  ['CredentialPut', APISIX.CredentialPut, { id: '1', plugins }],
  ['PluginConfigPut', APISIX.PluginConfigPut, { id: '1', plugins }],
  ['Proto', APISIX.Proto, { ...stored, content: 'c' }],
  ['ProtoPost', APISIX.ProtoPost, { content: 'c' }],
  [
    'Secret',
    APISIX.Secret,
    { id: '1', manager: 'vault', uri: 'u', prefix: 'p', token: 't' },
  ],
] as const;

describe('schema parse results', () => {
  it.each(unchanged)('%s adds and drops no key', (_, schema, input) => {
    expect(schema.parse(input)).toStrictEqual(input);
  });

  it('turns an integer id into a string', () => {
    expect(APISIX.Route.parse({ ...stored, service_id: 10001 }).service_id).toBe(
      '10001'
    );
  });

  it('fills the upstream form flags', () => {
    expect(FormPartUpstreamSchema.parse({ id: '1' })).toStrictEqual({
      id: '1',
      __checksEnabled: false,
      __checksPassiveEnabled: false,
    });
  });

  it('strips a key the schema does not know', () => {
    expect(APISIX.ProtoPost.parse({ content: 'c', extra: 1 })).toStrictEqual({
      content: 'c',
    });
  });
});
