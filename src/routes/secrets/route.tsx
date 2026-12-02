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
import { createDataTableColumnHelper } from '@api7/ui-components/data-table';
import { createFileRoute, Outlet } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { getSecretListQueryOptions } from '@/apis/hooks';
import { ContentCard } from '@/components/page/ContentCard';
import { CopyableId } from '@/components/page/CopyableId';
import { DeleteResourceMenuItem } from '@/components/page/DeleteResourceBtn';
import { EditRowAction } from '@/components/page/EditRowAction';
import { ResourceList } from '@/components/page/ResourceList';
import { actionsColumn, RowActions } from '@/components/page/RowActions';
import { TableText, TableTime } from '@/components/page/TableCells';
import { TableLink } from '@/components/page/TableLink';
import { ToAddPageBtn } from '@/components/page/ToAddPageBtn';
import { useResourceList } from '@/components/page/useResourceList';
import { API_SECRETS } from '@/config/constant';
import { useStableColumns } from '@/hooks/useStableColumns';
import type { APISIXType } from '@/types/schema/apisix';

type Row = APISIXType['RespSecretItem'];
const helper = createDataTableColumnHelper<Row>();
const FIELDS = [] as const;
const UPDATED = (row: Row) =>
  (row.value as { update_time?: number }).update_time;

const SecretList = () => {
  const { t } = useTranslation();
  const list = useResourceList({
    fields: FIELDS,
    queryOptions: getSecretListQueryOptions,
  });

  const columns = useStableColumns([
    helper.display({
      id: 'id',
      header: 'ID',
      cell: ({ row }) => (
        <CopyableId value={row.original.value.id}>
          <TableLink
            to="/secrets/$manager/$id"
            search={true}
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
    helper.accessor(UPDATED, {
      id: 'update_time',
      header: t('form.info.update_time'),
      enableSorting: false,
      meta: { className: 'w-36' },
      cell: ({ getValue }) => <TableTime value={getValue()} />,
    }),
    helper.display({
      id: 'actions',
      ...actionsColumn(t),
      cell: ({ row }) => (
        <RowActions label={row.original.value.id}>
          <EditRowAction
            to="/secrets/$manager/$id"
            params={{
              manager: row.original.value.manager,
              id: row.original.value.id,
            }}
          />
          <DeleteResourceMenuItem
            name={t('secrets.singular')}
            target={row.original.value.id}
            api={`${API_SECRETS}/${row.original.value.manager}/${row.original.value.id}`}
            onSuccess={list.afterDelete}
          />
        </RowActions>
      ),
    }),
  ]);

  return (
    <ResourceList
      className="[&_table]:min-w-[640px]"
      list={list}
      columns={columns}
      getRowId={(row) => row.value.id}
      deleteTarget={(row) => ({
        name: row.value.id,
        api: `${API_SECRETS}/${row.value.manager}/${row.value.id}`,
      })}
      resource="secrets"
      add={
        <ToAddPageBtn
          to="/secrets/add"
          label={t('info.add.title', { name: t('secrets.singular') })}
        />
      }
    />
  );
};

function RouteComponent() {
  const { t } = useTranslation();
  return (
    <>
      <ContentCard
        title={t('sources.secrets')}
        description={t('sourceDescriptions.secrets')}
      >
        <SecretList />
      </ContentCard>
      <Outlet />
    </>
  );
}

export const Route = createFileRoute('/secrets')({
  component: RouteComponent,
});
