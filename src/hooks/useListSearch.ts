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
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';

import { LIST_PAGE_SIZES } from '@/config/constant';
import {
  readListSearch,
  type SearchField,
  type SearchValues,
} from '@/utils/list-search';

import { useDebouncedValue } from './useDebouncedValue';

const DEBOUNCE_MS = 400;

const pick = (fields: readonly SearchField[], values: SearchValues) =>
  fields.map((field) => (values[field] ?? '').trim());

/**
 * The page and the conditions of a list, kept in the address, so that a copy of
 * the address shows the same list. A default is not written. The address is
 * replaced, so that back does not walk through the typing. A condition is typed
 * into a box of its own and goes to the address when the typing has stopped,
 * from the first page.
 */
export function useListSearch(fields: readonly SearchField[]) {
  const raw = useSearch({ strict: false }) as Record<string, unknown>;
  const navigate = useNavigate();
  const { page, values } = readListSearch(raw, fields);

  const write = (patch: Record<string, string | number | undefined>) => {
    void navigate({
      search: ((previous: Record<string, unknown>) => {
        const next = { ...previous };
        for (const [key, value] of Object.entries(patch)) {
          if (value === undefined || value === '') delete next[key];
          else next[key] = value;
        }
        return next;
      }) as never,
      to: '.',
      replace: true,
      resetScroll: false,
    });
  };

  // The conditions of the address are written by this hook after the typing, or
  // by someone else (back, a link). A change of the second kind is taken into
  // the boxes, and the first is not, or a box would jump back while the typing
  // goes on. `written` is what this hook last wrote or took.
  const [texts, setTexts] = useState<SearchValues>(values);
  const address = JSON.stringify(pick(fields, values));
  const typed = JSON.stringify(pick(fields, texts));
  const written = useRef(address);
  const debounced = useDebouncedValue(typed, DEBOUNCE_MS);

  useEffect(() => {
    if (debounced === written.current) return;
    written.current = debounced;
    const next = JSON.parse(debounced) as string[];
    write({
      ...Object.fromEntries(fields.map((field, i) => [field, next[i]])),
      page: undefined,
    });
    // Only a change of the debounced text writes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  // After the effect that writes, so that what this hook wrote is recorded
  // before it comes back as the conditions of the address.
  useEffect(() => {
    if (address === written.current) return;
    written.current = address;
    // The address is the external source of these boxes. The comparison above
    // tells a change from outside from one that this hook wrote.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (address !== typed) setTexts(values);
    // Only a change of the address is taken into the boxes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [address]);

  return {
    page,
    values,
    texts,
    filtered: Object.keys(values).length > 0,
    setText: (field: SearchField, value: string) =>
      setTexts((current) => ({ ...current, [field]: value })),
    setPage: ({ pageIndex, pageSize }: typeof page) =>
      write({
        page: pageIndex > 0 ? pageIndex + 1 : undefined,
        page_size: pageSize === LIST_PAGE_SIZES[0] ? undefined : pageSize,
      }),
  };
}
