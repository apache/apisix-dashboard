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

import { getSecretListQueryOptions, useSecretList } from '@/apis/hooks';
import { ContentCard } from '@/components/page/ContentCard';
import { CopyableId } from '@/components/page/CopyableId';
import { DeleteResourceMenuItem } from '@/components/page/DeleteResourceBtn';
import { ListEmptyState } from '@/components/page/ListEmptyState';
import { actionsColumn, RowActions } from '@/components/page/RowActions';
import { TableText } from '@/components/page/TableCells';
import { TableLink } from '@/components/page/TableLink';
import { ToAddPageBtn } from '@/components/page/ToAddPageBtn';
import { API_SECRETS, LIST_PAGE_SIZES } from '@/config/constant';
import { queryClient } from '@/config/global';
import { useStableColumns } from '@/hooks/useStableColumns';
import { useTableSearch } from '@/hooks/useTableSearch';
import type { APISIXType } from '@/types/schema/apisix';
import { pageSearchSchema } from '@/types/schema/pageSearch';

type Row = APISIXType['RespSecretList']['data']['list'][number];
const helper = createDataTableColumnHelper<Row>();

const SecretList = () => {
  const { t } = useTranslation();
  const { data, isLoading, refetch } = useSecretList();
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
            to="/secrets/detail/$manager/$id"
            params={{
              manager: row.original.value.manager,
              id: row.original.value.id,
            }}
            title={row.original.value.id}
          >
            {row.original.value.id}
          </TableLink>
        </CopyableId>
      ),
    }),
    helper.accessor((row) => row.value.manager, {
      id: 'manager',
      header: t('form.secrets.manager'),
      enableSorting: false,
      meta: { className: 'w-40' },
      cell: ({ getValue }) => <TableText value={getValue()} />,
    }),
    helper.display({
      id: 'actions',
      ...actionsColumn(t),
      cell: ({ row }) => (
        <RowActions label={row.original.value.id}>
          <DeleteResourceMenuItem
            name={t('secrets.singular')}
            target={row.original.value.id}
            api={`${API_SECRETS}/${row.original.value.manager}/${row.original.value.id}`}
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
          to="/secrets/add"
          label={t('info.add.title', { name: t('secrets.singular') })}
        />
      </div>
      <DataTable
        className="[&_table]:min-w-[520px] [&_table]:table-fixed"
        columns={columns}
        data={rows}
        getRowId={(row) => row.value.id}
        loading={isLoading}
        manualPagination
        rowCount={data?.total ?? 0}
        pageSizeOptions={LIST_PAGE_SIZES}
        pagination={page}
        onPaginationChange={setPage}
        paginationLabel={t('sources.secrets')}
        empty={<ListEmptyState resource="secrets" />}
      />
    </>
  );
};

function RouteComponent() {
  const { t } = useTranslation();

  return (
    <ContentCard title={t('sources.secrets')}>
      <SecretList />
    </ContentCard>
  );
}

export const Route = createFileRoute('/secrets/')({
  component: RouteComponent,
  validateSearch: pageSearchSchema,
  loaderDeps: ({ search }) => search,
  loader: ({ deps }) =>
    queryClient.ensureQueryData(getSecretListQueryOptions(deps)),
});
