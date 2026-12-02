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

import { describeRef, REFS, type ResourceRefTarget } from './resource-ref';

// The `satisfies` on REFS checks the route strings against the generated
// route tree and nothing else: the factory slot is erased to
// `(id: string) => unknown`, which every factory satisfies for every key,
// so pairing `upstreams` with the *service* query compiles clean and lists
// the wrong resource. This is the check the type system cannot make.
//
// The discriminator is the query key: the factories (src/apis/hooks.ts)
// put their `key` at position 0 of every queryKey they build, so each one
// identifies itself without being compared by reference.
const EXPECTED: Record<
  ResourceRefTarget,
  { detail: string; list: string; add: string }
> = {
  upstreams: { detail: 'upstream', list: 'upstreams', add: '/upstreams/add' },
  services: { detail: 'service', list: 'services', add: '/services/add' },
  pluginConfigs: {
    detail: 'plugin_config',
    list: 'plugin_configs',
    add: '/plugin_configs/add',
  },
  consumerGroups: {
    detail: 'consumer_group',
    list: 'consumer_groups',
    add: '/consumer_groups/add',
  },
  ssls: { detail: 'ssl', list: 'ssls', add: '/ssls/add' },
  streamRoutes: {
    detail: 'stream_route',
    list: 'stream_routes',
    add: '/stream_routes/add',
  },
};

describe('REFS', () => {
  it('covers exactly the referenceable resources', () => {
    expect(Object.keys(REFS).sort()).toEqual(Object.keys(EXPECTED).sort());
  });

  it.each(Object.keys(EXPECTED) as ResourceRefTarget[])(
    '%s pairs its own queries with its own add page',
    (resource) => {
      const { detail, list, add } = EXPECTED[resource];
      expect(REFS[resource].getQueryOptions('an-id').queryKey).toEqual([
        detail,
        'an-id',
      ]);
      expect(
        REFS[resource].getListQueryOptions({ page: 1, page_size: 10 })
          .queryKey[0]
      ).toBe(list);
      expect(REFS[resource].add).toBe(add);
    }
  );
});

describe('describeRef', () => {
  it('names a resource and keeps its id below', () => {
    expect(describeRef({ id: '1', name: 'api' })).toEqual({
      title: 'api',
      detail: '1',
    });
  });

  it('tells certificates apart by SNI and type', () => {
    expect(
      describeRef({ id: '1', snis: ['a.test', 'b.test'], type: 'client' })
    ).toEqual({ title: 'a.test, b.test', detail: 'client · 1' });
  });

  it('shows the id once when there is nothing else', () => {
    expect(describeRef({ id: '1' })).toEqual({ title: '1', detail: '' });
  });
});
