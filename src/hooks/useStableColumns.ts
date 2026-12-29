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
import type { DataTableColumnDef } from '@api7/ui-components/data-table';
import type { RowData } from '@tanstack/react-table';
import { useMemo, useRef } from 'react';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Column<TData extends RowData> = DataTableColumnDef<TData, any>;

// What a column says about itself apart from its functions: its id, a header that is text, the other flags, the class of its
// cells and what its filter offers (the options with their counts). The cells are kept while this stays the same. A change in
// it, such as a count in a filter, builds the columns anew, which is what the table needs to show it.
export function describe<TData extends RowData>(column: Column<TData>): string {
  const own = Object.entries(column)
    .filter(([, value]) =>
      ['string', 'number', 'boolean'].includes(typeof value)
    )
    .map(([key, value]) => `${key}=${String(value)}`);
  const meta = (
    column as {
      meta?: {
        className?: string;
        filter?: {
          label: string;
          defaultValue?: string[];
          options: { value: string; label: unknown; count?: number }[];
        };
      };
    }
  ).meta;
  const filter = meta?.filter;
  return [
    ...own,
    `class=${meta?.className ?? ''}`,
    filter
      ? `filter=${filter.label}|${(filter.defaultValue ?? []).join(',')}|${filter.options.map((option) => `${option.value}:${String(option.label)}:${option.count ?? ''}`).join(',')}`
      : '',
  ].join(';');
}

// A `DataTable` shows a cell by rendering the `cell` function of its column as a component. The columns of a table are built
// inside the component, so they are a new array with new functions at every render, and React takes each of them for a new
// component: the cells are unmounted and mounted again. A menu that is open, a select or a button that has the focus loses
// its state at every render of the page. This keeps one function per column for as long as the columns stay the same (what
// `describe` reads), and that function calls the `cell` and the `header` of the latest render, so what a cell
// shows is always current and its elements are kept.
export function useStableColumns<TData extends RowData>(
  columns: Column<TData>[]
): Column<TData>[] {
  const latest = useRef(columns);
  // Written while rendering on purpose: the cells are rendered after this, in the same pass, and have to read this render.
  // eslint-disable-next-line react-hooks/refs
  latest.current = columns;
  const shape = columns.map(describe).join('\u0000');
  return useMemo(
    // eslint-disable-next-line react-hooks/refs
    () => latest.current.map((column, index) => keep(column, index, latest)),
    // `shape` is the cache key: the columns are read through the ref
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [shape]
  );
}

function keep<TData extends RowData>(
  column: Column<TData>,
  index: number,
  latest: { current: Column<TData>[] }
): Column<TData> {
  const kept = { ...column } as Record<string, unknown>;
  for (const part of ['cell', 'header'] as const) {
    if (typeof column[part] !== 'function') continue;
    kept[part] = (context: unknown) => {
      const current = latest.current[index]?.[part];
      return typeof current === 'function'
        ? (current as (context: unknown) => unknown)(context)
        : current;
    };
  }
  return kept as unknown as Column<TData>;
}
