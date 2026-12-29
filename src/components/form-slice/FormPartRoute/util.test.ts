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

import type { RoutePostType } from './schema';
import { produceRoute, produceSingleToLists, produceVarsToAPI } from './util';

const route = (vars?: string) => ({ uri: '/a', vars }) as RoutePostType;

describe('produceVarsToAPI', () => {
  it('parses the JSON text into the expressions', () => {
    expect(produceVarsToAPI(route('[["arg_a","==","1"]]')).vars).toEqual([
      ['arg_a', '==', '1'],
    ]);
  });

  it.each(['', '   ', '\n'])('drops blank text %j instead of throwing', (v) => {
    expect('vars' in produceVarsToAPI(route(v))).toBe(false);
  });

  it('leaves a route without vars as it is', () => {
    expect(produceVarsToAPI(route()).vars).toBeUndefined();
  });
});

describe('uri, host and remote address lists', () => {
  it('turns a single value into the list', () => {
    expect(
      produceSingleToLists({
        uri: '/a',
        host: 'a.com',
        remote_addr: '10.0.0.1',
      })
    ).toEqual({
      uris: ['/a'],
      hosts: ['a.com'],
      remote_addrs: ['10.0.0.1'],
    });
  });

  it('keeps a stored list, with a single value of it only once', () => {
    expect(produceSingleToLists({ uri: '/a', uris: ['/a', '/b'] })).toEqual({
      uris: ['/a', '/b'],
    });
    expect(produceSingleToLists({ hosts: ['a.com'] })).toEqual({
      hosts: ['a.com'],
    });
  });

  it('is not sent when it is empty', () => {
    expect(
      produceRoute({ name: 'a', uris: ['/a'], hosts: [], remote_addrs: [] })
    ).toEqual({ name: 'a', uris: ['/a'] });
  });
});
