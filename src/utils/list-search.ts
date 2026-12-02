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
import { LIST_PAGE_SIZES } from '@/config/constant';
import type { PageSearchType } from '@/types/schema/pageSearch';

/** A condition of a list, named as the parameter of the Admin API. */
export type SearchField =
  | 'name'
  | 'uri'
  | 'label'
  | 'service_id'
  | 'upstream_id';

export type SearchValues = Partial<Record<SearchField, string>>;

export type ListSearchState = {
  page: { pageIndex: number; pageSize: number };
  values: SearchValues;
};

const text = (value: unknown) =>
  value === undefined || value === null ? '' : String(value).trim();

/**
 * The state of a list as the address has it. The address can be anything, so
 * what is not valid is the default.
 */
export const readListSearch = (
  raw: Record<string, unknown>,
  fields: readonly SearchField[]
): ListSearchState => {
  const page = Number(raw.page);
  const size = Number(raw.page_size);
  const values: SearchValues = {};
  for (const field of fields) {
    const value = text(raw[field]);
    if (value) values[field] = value;
  }
  return {
    page: {
      pageIndex: Number.isInteger(page) && page >= 1 ? page - 1 : 0,
      pageSize: LIST_PAGE_SIZES.includes(size) ? size : LIST_PAGE_SIZES[0],
    },
    values,
  };
};

/**
 * The Admin API matches `name` and `uri` as regular expressions, with the case.
 * This is the expression for "contains what is typed, in any case".
 */
export const containsPattern = (typed: string) =>
  `(?i)${typed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`;

/** The parameters that ask the Admin API for what the state shows. */
export const listParams = (
  { page, values }: ListSearchState,
  fixed: { service_id?: string } = {}
): PageSearchType => {
  const { name, uri, label, service_id, upstream_id } = values;
  const filter = {
    ...(service_id && { service_id }),
    ...(upstream_id && { upstream_id }),
    ...fixed,
  };
  return {
    page: page.pageIndex + 1,
    page_size: page.pageSize,
    ...(name && { name: containsPattern(name) }),
    ...(uri && { uri: containsPattern(uri) }),
    ...(label && { label }),
    ...(Object.keys(filter).length > 0 && { filter }),
  };
};
