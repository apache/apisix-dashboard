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
import { Alert, AlertDescription, Button, Input } from '@api7/ui-components';
import { DataTable } from '@api7/ui-components/data-table';
import { type ComponentProps, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { ListEmptyState } from '@/components/page/ListEmptyState';
import { LIST_PAGE_SIZES } from '@/config/constant';
import type { Resources } from '@/config/i18n';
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
  'fields' | 'search' | 'total' | 'loading' | 'error' | 'retry'
>;

export type ResourceListProps<T extends object> = {
  list: List & { rows: T[] };
  columns: ComponentProps<typeof DataTable<T>>['columns'];
  getRowId: (row: T) => string;
  resource: keyof Resources['en']['common']['sources'];
  /** The control that adds a resource, at the end of the toolbar. */
  add: ReactNode;
  /** Sets the width below which the table scrolls. */
  className?: string;
  /** `false` for a list that the Admin API gives whole. */
  paginated?: boolean;
};

/** A list page: the conditions, the Add control and the table. */
export function ResourceList<T extends object>(props: ResourceListProps<T>) {
  const { list, columns, getRowId, resource, add, className } = props;
  const { paginated = true } = props;
  const { t } = useTranslation();
  const { fields, search, rows, total, loading, error, retry } = list;

  return (
    <>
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
      <div className="flex items-start gap-3 pb-3">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">
          {fields.map((field, index) => (
            <Input
            key={field}
            type="search"
            aria-label={t(PLACEHOLDERS[field])}
            placeholder={t(PLACEHOLDERS[field])}
            value={search.texts[field] ?? ''}
            onChange={(event) => search.setText(field, event.target.value)}
            className={
                index === 0
                  ? 'min-w-48 max-w-xs flex-[2]'
                  : 'min-w-28 max-w-40 flex-1'
              }
          />
          ))}
        </div>
        {/* in line with the first row of boxes, however many rows there are */}
        <div className="flex h-8 items-center">{add}</div>
      </div>
      <DataTable
        className={`[&_table]:table-fixed ${className ?? ''}`}
        columns={columns}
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
    </>
  );
}
