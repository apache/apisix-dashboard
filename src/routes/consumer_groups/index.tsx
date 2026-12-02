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
  getConsumerGroupListQueryOptions,
  useConsumerGroupList,
} from '@/apis/hooks';
import { ContentCard } from '@/components/page/ContentCard';
import { CopyableId } from '@/components/page/CopyableId';
import { DeleteResourceMenuItem } from '@/components/page/DeleteResourceBtn';
import { ListEmptyState } from '@/components/page/ListEmptyState';
import { actionsColumn, RowActions } from '@/components/page/RowActions';
import { TableText, TableTime } from '@/components/page/TableCells';
import { TableLink } from '@/components/page/TableLink';
import { ToAddPageBtn } from '@/components/page/ToAddPageBtn';
import { API_CONSUMER_GROUPS, LIST_PAGE_SIZES } from '@/config/constant';
import { queryClient } from '@/config/global';
import { useStableColumns } from '@/hooks/useStableColumns';
import { useTableSearch } from '@/hooks/useTableSearch';
import type { APISIXType } from '@/types/schema/apisix';
import { pageSearchSchema } from '@/types/schema/pageSearch';

type Row = APISIXType['RespConsumerGroupItem'];
const helper = createDataTableColumnHelper<Row>();

const ConsumerGroupsList = () => {
  const { t } = useTranslation();
  const { data, isLoading, refetch } = useConsumerGroupList();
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
          <TableLink
            to="/consumer_groups/detail/$id"
            params={{ id: row.original.value.id }}
            title={row.original.value.id}
          >
            {row.original.value.id}
          </TableLink>
        </CopyableId>
      ),
    }),
    helper.accessor((row) => (row.value as { name?: string }).name, {
      id: 'name',
      header: t('form.basic.name'),
      enableSorting: false,
      meta: { className: 'w-48' },
      cell: ({ getValue }) => <TableText value={getValue()} />,
    }),
    helper.accessor((row) => row.value.desc, {
      id: 'desc',
      header: t('form.basic.desc'),
      enableSorting: false,
      meta: { className: 'w-56' },
      cell: ({ getValue }) => <TableText value={getValue()} />,
    }),
    helper.accessor((row) => row.value.update_time, {
      id: 'update_time',
      header: t('form.info.update_time'),
      enableSorting: false,
      meta: { className: 'w-44' },
      cell: ({ getValue }) => <TableTime value={getValue()} />,
    }),
    helper.display({
      id: 'actions',
      ...actionsColumn(t),
      cell: ({ row }) => (
        <RowActions label={row.original.value.id}>
          <DeleteResourceMenuItem
            name={t('consumerGroups.singular')}
            target={row.original.value.id}
            api={`${API_CONSUMER_GROUPS}/${row.original.value.id}`}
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
          to="/consumer_groups/add"
          label={t('info.add.title', { name: t('consumerGroups.singular') })}
        />
      </div>
      <DataTable
        className="[&_table]:min-w-[900px] [&_table]:table-fixed"
        columns={columns}
        data={rows}
        getRowId={(row) => row.value.id}
        loading={isLoading}
        manualPagination
        rowCount={data?.total ?? 0}
        pageSizeOptions={LIST_PAGE_SIZES}
        pagination={page}
        onPaginationChange={setPage}
        paginationLabel={t('sources.consumerGroups')}
        empty={<ListEmptyState resource="consumerGroups" />}
      />
    </>
  );
};

function RouteComponent() {
  const { t } = useTranslation();
  return (
    <ContentCard title={t('sources.consumerGroups')}>
      <ConsumerGroupsList />
    </ContentCard>
  );
}

export const Route = createFileRoute('/consumer_groups/')({
  component: RouteComponent,
  validateSearch: pageSearchSchema,
  loaderDeps: ({ search }) => search,
  loader: ({ deps }) =>
    queryClient.ensureQueryData(getConsumerGroupListQueryOptions(deps)),
});
