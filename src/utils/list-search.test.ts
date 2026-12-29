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

import { containsPattern, listParams, readListSearch } from './list-search';

const ALL = ['name', 'uri', 'label', 'service_id', 'upstream_id'] as const;

describe('readListSearch', () => {
  it('starts on the first page of ten with no condition', () => {
    expect(readListSearch({}, ALL)).toEqual({
      page: { pageIndex: 0, pageSize: 10 },
      values: {},
    });
  });

  it.each([{ page: 0 }, { page: 'abc' }, { page: 1.5 }, { page_size: 15 }])(
    'takes the default for %o',
    (raw) => {
      expect(readListSearch(raw, ALL).page).toEqual({
        pageIndex: 0,
        pageSize: 10,
      });
    }
  );

  it('reads the page, the size and the conditions as text', () => {
    expect(
      readListSearch({ page: '3', page_size: 20, name: 123, label: true }, ALL)
    ).toEqual({
      page: { pageIndex: 2, pageSize: 20 },
      values: { name: '123', label: 'true' },
    });
  });

  it('leaves out a condition that the list does not offer', () => {
    expect(
      readListSearch({ name: 'a', uri: '/b', label: ' ' }, ['name']).values
    ).toEqual({ name: 'a' });
  });
});

describe('containsPattern', () => {
  // the Admin API takes a PCRE with an inline flag, which JavaScript lacks
  const matches = (typed: string, value: string) => {
    const pattern = containsPattern(typed);
    expect(pattern.startsWith('(?i)')).toBe(true);
    return new RegExp(pattern.slice(4), 'i').test(value);
  };

  it('matches what is typed as it is, in any case', () => {
    const typed = 'a.b(c)[d]\\e+f*g?h^i$j{k}|l';
    expect(matches(typed, `x ${typed.toUpperCase()} y`)).toBe(true);
    expect(matches('a.b', 'axb')).toBe(false);
  });
});

describe('listParams', () => {
  const page = { pageIndex: 1, pageSize: 20 };

  it('sends nothing for a condition that is empty', () => {
    expect(listParams({ page, values: {} })).toEqual({
      page: 2,
      page_size: 20,
    });
  });

  it('puts the ids into the filter, beside a fixed one', () => {
    expect(
      listParams(
        {
          page,
          values: { name: 'a', uri: '/b', label: 'env', upstream_id: 'u1' },
        },
        { service_id: 's1' }
      )
    ).toEqual({
      page: 2,
      page_size: 20,
      name: '(?i)a',
      uri: '(?i)/b',
      label: 'env',
      filter: { service_id: 's1', upstream_id: 'u1' },
    });
  });
});
