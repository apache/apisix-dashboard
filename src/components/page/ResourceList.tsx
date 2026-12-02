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
import {
  Alert,
  AlertDescription,
  Badge,
  Button,
  Input,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@api7/ui-components';
import { DataTable } from '@api7/ui-components/data-table';
import {
  type ChangeEvent,
  type ComponentProps,
  type ReactNode,
  useMemo,
} from 'react';
import { useTranslation } from 'react-i18next';

import {
  BulkBar,
  BulkFailures,
  SelectionProvider,
} from '@/components/page/bulk-selection';
import { ListEmptyState } from '@/components/page/ListEmptyState';
import { SELECT_COLUMN } from '@/components/page/selectColumn';
import { useBulkSelection } from '@/components/page/useBulkSelection';
import { LIST_PAGE_SIZES } from '@/config/constant';
import type { Resources } from '@/config/i18n';
import type { DeleteTarget } from '@/utils/bulk-delete';
import type { SearchField } from '@/utils/list-search';

import type { useResourceList } from './useResourceList';

const PLACEHOLDERS = {
  name: 'list.search.name',
  uri: 'list.search.uri',
  label: 'list.search.label',
  service_id: 'list.search.serviceId',
  upstream_id: 'list.search.upstreamId',
} as const satisfies Record<SearchField, string>;

type List = Pick<
  ReturnType<typeof useResourceList<unknown, readonly unknown[]>>,
  | 'fields'
  | 'search'
  | 'total'
  | 'loading'
  | 'error'
  | 'retry'
  | 'afterDelete'
>;

export type ResourceListProps<T extends object> = {
  list: List & { rows: T[] };
  columns: ComponentProps<typeof DataTable<T>>['columns'];
  getRowId: (row: T) => string;
  /** What deleting a row deletes. With it, rows can be selected. */
  deleteTarget?: (row: T) => DeleteTarget;
  resource: keyof Resources['en']['common']['sources'];
  /** The control that adds a resource, at the end of the toolbar. */
  add: ReactNode;
  /** Sets the width below which the table scrolls. */
  className?: string;
  /** `false` for a list that the Admin API gives whole. */
  paginated?: boolean;
};

/**
 * The search of a list: one box for the first condition, and the others behind
 * a button that counts those that are on.
 */
function SearchToolbar({ fields, search }: Pick<List, 'fields' | 'search'>) {
  const { t } = useTranslation();
  const [main, ...others] = fields;
  if (!main) return null;
  const active = others.filter((field) => search.values[field]).length;
  const box = (field: SearchField) => ({
    type: 'search',
    value: search.texts[field] ?? '',
    onChange: (event: ChangeEvent<HTMLInputElement>) =>
      search.setText(field, event.target.value),
  });

  return (
    <>
      <Input
        {...box(main)}
        aria-label={t(PLACEHOLDERS[main])}
        placeholder={t(PLACEHOLDERS[main])}
        className="w-80 max-w-full"
      />
      {others.length > 0 && (
        <Popover>
          <PopoverTrigger render={<Button variant="outline" />}>
            {t('list.filters')} {active > 0 && <Badge>{active}</Badge>}
          </PopoverTrigger>
          <PopoverContent align="start" className="flex w-72 flex-col gap-3 p-3">
            {others.map((field) => (
              <label key={field} className="flex flex-col gap-1 text-xs">
                {t(PLACEHOLDERS[field])}
                <Input {...box(field)} />
              </label>
            ))}
            <Button
              variant="link"
              size="sm"
              className="self-end"
              onClick={() => others.forEach((f) => search.setText(f, ''))}
            >
              {t('list.clearFilters')}
            </Button>
          </PopoverContent>
        </Popover>
      )}
    </>
  );
}

/** A list page: the search, the Add control and the table. */
export function ResourceList<T extends object>(props: ResourceListProps<T>) {
  const { list, columns, getRowId, resource, add, className } = props;
  const { paginated = true, deleteTarget } = props;
  const { t } = useTranslation();
  const { fields, search, rows, total, loading, error, retry } = list;
  const selection = useBulkSelection({
    rows,
    target: deleteTarget,
    scope: JSON.stringify([search.page, search.values]),
    afterDelete: list.afterDelete,
  });
  const { selectable } = selection;
  const shown = useMemo(
    () => (selectable ? [SELECT_COLUMN, ...columns] : columns),
    [selectable, columns]
  );

  return (
    <SelectionProvider value={selection}>
      {error && (
        <Alert variant="destructive" className="mb-3">
          <AlertDescription className="flex flex-wrap items-center gap-2">
            {error.message}
            <Button variant="link" size="sm" onClick={() => void retry()}>
              {t('error.retry')}
            </Button>
          </AlertDescription>
        </Alert>
      )}
      <BulkFailures selection={selection} />
      <div className="flex flex-wrap items-center gap-3 pb-3">
        <SearchToolbar fields={fields} search={search} />
        <div className="ml-auto flex flex-wrap items-center gap-3">
          <BulkBar selection={selection} />
          {add}
        </div>
      </div>
      <DataTable
        className={`[&_table]:table-fixed ${className ?? ''}`}
        columns={shown}
        data={rows}
        getRowId={getRowId}
        loading={loading}
        manualPagination
        {...(paginated
          ? {
              rowCount: total,
              pageSizeOptions: LIST_PAGE_SIZES,
              pagination: search.page,
              onPaginationChange: search.setPage,
              paginationLabel: t(`sources.${resource}`),
            }
          : { hidePagination: true, rowCount: rows.length })}
        empty={
          <ListEmptyState resource={resource} filtered={search.filtered} />
        }
      />
    </SelectionProvider>
  );
}
