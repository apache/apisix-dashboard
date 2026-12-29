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

import { getUpstreamListQueryOptions } from '@/apis/hooks';
import { ContentCard } from '@/components/page/ContentCard';
import { DeleteResourceMenuItem } from '@/components/page/DeleteResourceBtn';
import { EditRowAction } from '@/components/page/EditRowAction';
import { IdentityCell, LabelsCell } from '@/components/page/ListCells';
import { ResourceList } from '@/components/page/ResourceList';
import { actionsColumn, RowActions } from '@/components/page/RowActions';
import { TableText, TableTime } from '@/components/page/TableCells';
import { TableLink } from '@/components/page/TableLink';
import { ToAddPageBtn } from '@/components/page/ToAddPageBtn';
import { useResourceList } from '@/components/page/useResourceList';
import { API_UPSTREAMS } from '@/config/constant';
import { useStableColumns } from '@/hooks/useStableColumns';
import type { APISIXType } from '@/types/schema/apisix';

type Row = APISIXType['RespUpstreamItem'];
const helper = createDataTableColumnHelper<Row>();
const FIELDS = ['name', 'label'] as const;
const UPDATED = (row: Row) =>
  (row.value as { update_time?: number }).update_time;

const UpstreamList = () => {
  const { t } = useTranslation();
  const list = useResourceList({
    fields: FIELDS,
    queryOptions: getUpstreamListQueryOptions,
  });

  const columns = useStableColumns([
    helper.display({
      id: 'identity',
      header: t('form.basic.name'),
      cell: ({ row }) => (
        <IdentityCell
          id={row.original.value.id}
          name={row.original.value.name}
          link={(text) => (
            <TableLink
              to="/upstreams/$id"
              params={{ id: row.original.value.id }}
              search={true}
              title={text}
            >
              {text}
            </TableLink>
          )}
        />
      ),
    }),
    helper.accessor((row) => row.value.scheme, {
      id: 'scheme',
      header: t('form.upstreams.scheme'),
      enableSorting: false,
      meta: { className: 'w-28' },
      cell: ({ getValue }) => <TableText value={getValue()} />,
    }),
    helper.accessor((row) => row.value.desc, {
      id: 'desc',
      header: t('form.basic.desc'),
      enableSorting: false,
      meta: { className: 'w-64' },
      cell: ({ getValue }) => <TableText value={getValue()} />,
    }),
    helper.display({
      id: 'labels',
      header: t('form.basic.labels.title'),
      meta: { className: 'w-56' },
      cell: ({ row }) => <LabelsCell labels={row.original.value.labels} />,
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
            to="/upstreams/$id"
            params={{ id: row.original.value.id }}
          />
          <DeleteResourceMenuItem
            name={t('upstreams.singular')}
            target={row.original.value.id}
            api={`${API_UPSTREAMS}/${row.original.value.id}`}
            onSuccess={list.afterDelete}
          />
        </RowActions>
      ),
    }),
  ]);

  return (
    <ResourceList
      className="[&_table]:min-w-[900px]"
      list={list}
      columns={columns}
      getRowId={(row) => row.value.id}
      deleteTarget={(row) => ({
        name: (row.value as { name?: string }).name || row.value.id,
        api: `${API_UPSTREAMS}/${row.value.id}`,
      })}
      resource="upstreams"
      add={
        <ToAddPageBtn
          to="/upstreams/add"
          label={t('info.add.title', { name: t('upstreams.singular') })}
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
        title={t('sources.upstreams')}
        description={t('sourceDescriptions.upstreams')}
      >
        <UpstreamList />
      </ContentCard>
      <Outlet />
    </>
  );
}

export const Route = createFileRoute('/upstreams')({
  component: RouteComponent,
});
