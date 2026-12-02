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
import type { SortingState } from '@api7/ui-components/data-table';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';

import { useDebouncedValue } from './useDebouncedValue';

type Allowed = Record<string, readonly string[]>;

export interface TableSearchOptions<F extends Allowed> {
  // The sizes that a page may have. The first is the one a table starts with, and it is left out of the address.
  pageSizes: readonly number[];
  // The order a table starts in, left out of the address. Without it the table starts in no order.
  defaultSort?: SortingState;
  // The columns that the address may order by. Another column in the address is not taken.
  sortIds?: readonly string[];
  // The filters of the headers, each with the values that it may have. A filter that has none of them is not on.
  filters?: F;
  // How long the typing of the search has to stop before the search is written.
  debounceMs?: number;
}

export interface TableSearch<F extends Allowed> {
  page: { pageIndex: number; pageSize: number };
  setPage: (next: { pageIndex: number; pageSize: number }) => void;
  // What is in the box, and the search that is in the address and goes to the region. The box is ahead of the address while the
  // typing goes on.
  searchText: string;
  setSearchText: (text: string) => void;
  search: string;
  sorting: SortingState;
  setSorting: (next: SortingState) => void;
  filters: { [K in keyof F]: string[] };
  setFilter: (name: keyof F & string, values: string[]) => void;
  // Several filters in one step, to the first page: what a link that shows a part of the list sets.
  setFilters: (values: { [K in keyof F]?: string[] }) => void;
}

const KEYS = {
  page: 'page',
  size: 'page_size',
  query: 'q',
  sort: 'sort',
} as const;

const text = (value: unknown) =>
  value === undefined || value === null ? '' : String(value);

function sortOf(
  value: unknown,
  ids: readonly string[] | undefined
): SortingState | undefined {
  const match = /^([A-Za-z0-9_]+):(asc|desc)$/.exec(text(value));
  if (!match || (ids && !ids.includes(match[1]!))) return undefined;
  return [{ id: match[1]!, desc: match[2] === 'desc' }];
}

const sameSort = (a: SortingState, b: SortingState) =>
  a.length === b.length &&
  a.every(
    (item, index) => item.id === b[index]!.id && item.desc === b[index]!.desc
  );

// The state of a table that is kept in the address, so that a copy of the address shows the same page, search, order and filters.
// What is the default is not written, so the address of a table nobody has touched has nothing of it, and what is not valid is
// the default, so a wrong address shows the table as it starts. The state is changed with `replace`, a click on a header does not add a step
// to the history that the back button would have to go through. The search is typed in a box of its own and goes to the address
// when the typing has stopped, from the first page.
export function useTableSearch<F extends Allowed = Record<string, never>>(
  options: TableSearchOptions<F>
): TableSearch<F> {
  const {
    pageSizes,
    defaultSort = [],
    sortIds,
    filters: allowed = {} as F,
    debounceMs = 400,
  } = options;
  const raw = useSearch({ strict: false }) as Record<string, unknown>;
  const navigate = useNavigate();
  const defaultSize = pageSizes[0]!;

  const pageNumber = Number(raw[KEYS.page]);
  const sizeNumber = Number(raw[KEYS.size]);
  const page = {
    pageIndex:
      Number.isInteger(pageNumber) && pageNumber >= 1 ? pageNumber - 1 : 0,
    pageSize: pageSizes.includes(sizeNumber) ? sizeNumber : defaultSize,
  };
  const query = text(raw[KEYS.query]).trim();
  const sorting = sortOf(raw[KEYS.sort], sortIds) ?? defaultSort;
  const filters = {} as { [K in keyof F]: string[] };
  for (const name of Object.keys(allowed) as (keyof F & string)[]) {
    const chosen = text(raw[name]).split(',');
    filters[name] = allowed[name]!.filter((value) => chosen.includes(value));
  }

  // The search of the address is written by this hook after the typing, or by someone else (the back button, a link). A change of
  // the second kind is taken into the box, and the first is not, or the box would jump back while the typing goes on. `written` is
  // the search that this hook last wrote or took, and only effects change it, so a render never does.
  const [searchText, setSearchText] = useState(query);
  const written = useRef(query);

  const write = (patch: {
    page?: number;
    size?: number;
    query?: string;
    sorting?: SortingState;
    filters?: Record<string, string[]>;
  }) => {
    void navigate({
      search: ((previous: Record<string, unknown>) => {
        const next: Record<string, unknown> = { ...previous };
        const set = (key: string, value: unknown) =>
          value === undefined ? delete next[key] : (next[key] = value);
        if (patch.page !== undefined)
          set(KEYS.page, patch.page === 1 ? undefined : patch.page);
        if (patch.size !== undefined)
          set(KEYS.size, patch.size === defaultSize ? undefined : patch.size);
        if (patch.query !== undefined)
          set(KEYS.query, patch.query === '' ? undefined : patch.query);
        if (patch.sorting !== undefined) {
          const [first] = patch.sorting;
          set(
            KEYS.sort,
            !first || sameSort(patch.sorting, defaultSort)
              ? undefined
              : `${first.id}:${first.desc ? 'desc' : 'asc'}`
          );
        }
        for (const [name, values] of Object.entries(patch.filters ?? {}))
          set(name, values.length === 0 ? undefined : values.join(','));
        return next;
      }) as never,
      replace: true,
      resetScroll: false,
    });
  };

  const debounced = useDebouncedValue(searchText.trim(), debounceMs);
  useEffect(() => {
    if (debounced === written.current) return;
    written.current = debounced;
    write({ query: debounced, page: 1 });
  // Only a change of the debounced text writes; `write` is not a dependency.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);
  // After the effect that writes, so that a search this hook wrote has been recorded in `written` before it comes back as the
  // search of the address, and only a change that someone else made is taken into the box.
  useEffect(() => {
    if (query === written.current) return;
    written.current = query;
    if (query !== searchText.trim()) setSearchText(query);
  // Only a change of the address is taken into the box.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  return {
    page,
    setPage: (next) => write({ page: next.pageIndex + 1, size: next.pageSize }),
    searchText,
    setSearchText,
    search: query,
    sorting,
    setSorting: (next) => write({ sorting: next, page: 1 }),
    filters,
    setFilter: (name, values) =>
      write({ filters: { [name]: values }, page: 1 }),
    setFilters: (values) =>
      write({ filters: values as Record<string, string[]>, page: 1 }),
  };
}

// What a table keeps in the address, without the filters, which each table names itself.
const TABLE_KEYS = [KEYS.page, KEYS.size, KEYS.query, KEYS.sort];

// Clears the state of a table from the address. A page that shows another table in the same place (a tab of the credentials of a
// consumer for each kind) calls it when the table changes, so that the search and the page of the one are not asked of the other.
export function useResetTableSearch(extra: readonly string[] = []) {
  const navigate = useNavigate();
  return () =>
    void navigate({
      search: ((previous: Record<string, unknown>) => {
        const next = { ...previous };
        for (const key of [...TABLE_KEYS, ...extra]) delete next[key];
        return next;
      }) as never,
      replace: true,
      resetScroll: false,
    });
}
