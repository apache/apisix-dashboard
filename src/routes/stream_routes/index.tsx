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
  createDataTableColumnHelper,
  DataTable,
} from '@api7/ui-components/data-table';
import { createFileRoute } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import {
  getStreamRouteListQueryOptions,
  useStreamRouteList,
} from '@/apis/hooks';
import type { WithServiceIdFilter } from '@/apis/routes';
import { ContentCard } from '@/components/page/ContentCard';
import { CopyableId } from '@/components/page/CopyableId';
import { DeleteResourceMenuItem } from '@/components/page/DeleteResourceBtn';
import { ListEmptyState } from '@/components/page/ListEmptyState';
import { actionsColumn, RowActions } from '@/components/page/RowActions';
import { TableText } from '@/components/page/TableCells';
import { TableLink } from '@/components/page/TableLink';
import { ToAddPageBtn } from '@/components/page/ToAddPageBtn';
import { StreamRoutesErrorComponent } from '@/components/page-slice/stream_routes/ErrorComponent';
import { API_STREAM_ROUTES, LIST_PAGE_SIZES } from '@/config/constant';
import { queryClient } from '@/config/global';
import { useStableColumns } from '@/hooks/useStableColumns';
import { useTableSearch } from '@/hooks/useTableSearch';
import type { APISIXType } from '@/types/schema/apisix';
import type { APISIXListResponse } from '@/types/schema/apisix/type';
import { pageSearchSchema } from '@/types/schema/pageSearch';
import type { ListPageKeys } from '@/utils/listPageKeys';

export type StreamRouteRow = APISIXListResponse<
  APISIXType['StreamRoute']
>['list'][number];
type Row = StreamRouteRow;
const helper = createDataTableColumnHelper<Row>();

export type StreamRouteListProps = {
  routeKey: Extract<
    ListPageKeys,
    '/stream_routes/' | '/services/detail/$id/stream_routes/'
  >;
  /** Wraps the identifier in a link to the detail page of the stream route. */
  DetailLink: (props: {
    record: StreamRouteRow;
    children: React.ReactNode;
  }) => React.ReactNode;
  defaultParams?: Partial<WithServiceIdFilter>;
};

export const StreamRouteList = (props: StreamRouteListProps) => {
  const { routeKey, DetailLink, defaultParams } = props;
  const { t } = useTranslation();
  const { data, isLoading, refetch } = useStreamRouteList(
    routeKey,
    defaultParams
  );
  const { page, setPage } = useTableSearch({ pageSizes: LIST_PAGE_SIZES });
  const rows = data?.list ?? [];

  // The last row of a page that is not the first is gone: show the page before
  // it, which loads by itself. Otherwise read the list again.
  const afterDelete = () => {
    if (rows.length === 1 && page.pageIndex > 0) {
      setPage({ ...page, pageIndex: page.pageIndex - 1 });
      return;
    }
    return refetch();
  };

  const columns = useStableColumns([
    helper.accessor((row) => row.value.id, {
      id: 'id',
      header: 'ID',
      enableSorting: false,
      cell: ({ row }) => (
        <CopyableId value={row.original.value.id}>
          <DetailLink record={row.original}>{row.original.value.id}</DetailLink>
        </CopyableId>
      ),
    }),
    helper.accessor((row) => row.value.server_addr, {
      id: 'server_addr',
      header: t('form.streamRoutes.serverAddr'),
      enableSorting: false,
      meta: { className: 'w-48' },
      cell: ({ getValue }) => <TableText value={getValue()} />,
    }),
    helper.accessor((row) => row.value.server_port, {
      id: 'server_port',
      header: t('form.streamRoutes.serverPort'),
      enableSorting: false,
      meta: { className: 'w-32' },
      cell: ({ getValue }) => <TableText value={getValue()} />,
    }),
    helper.accessor((row) => row.value.desc, {
      id: 'desc',
      header: t('form.basic.desc'),
      enableSorting: false,
      meta: { className: 'w-56' },
      cell: ({ getValue }) => <TableText value={getValue()} />,
    }),
    helper.display({
      id: 'actions',
      ...actionsColumn(t),
      cell: ({ row }) => (
        <RowActions label={row.original.value.id}>
          <DeleteResourceMenuItem
            name={t('streamRoutes.singular')}
            target={row.original.value.id}
            api={`${API_STREAM_ROUTES}/${row.original.value.id}`}
            onSuccess={afterDelete}
          />
        </RowActions>
      ),
    }),
  ]);

  return (
    <>
      <div className="flex flex-wrap items-center justify-end gap-3 pb-3">
        <ToAddPageBtn
          to={`${routeKey}add`}
          label={t('info.add.title', { name: t('streamRoutes.singular') })}
        />
      </div>
      <DataTable
        className="[&_table]:min-w-[760px] [&_table]:table-fixed"
        columns={columns}
        data={rows}
        getRowId={(row) => row.value.id}
        loading={isLoading}
        manualPagination
        rowCount={data?.total ?? 0}
        pageSizeOptions={LIST_PAGE_SIZES}
        pagination={page}
        onPaginationChange={setPage}
        paginationLabel={t('sources.streamRoutes')}
        empty={<ListEmptyState resource="streamRoutes" />}
      />
    </>
  );
};

function StreamRouteComponent() {
  const { t } = useTranslation();

  return (
    <ContentCard title={t('sources.streamRoutes')}>
      <StreamRouteList
        routeKey="/stream_routes/"
        DetailLink={({ record, children }) => (
          <TableLink
            to="/stream_routes/detail/$id"
            params={{ id: record.value.id }}
            title={record.value.id}
          >
            {children}
          </TableLink>
        )}
      />
    </ContentCard>
  );
}

export const Route = createFileRoute('/stream_routes/')({
  component: StreamRouteComponent,
  errorComponent: StreamRoutesErrorComponent,
  validateSearch: pageSearchSchema,
  loaderDeps: ({ search }) => search,
  loader: ({ deps }) =>
    queryClient.ensureQueryData(getStreamRouteListQueryOptions(deps)),
});
