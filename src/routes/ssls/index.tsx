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
import { createFileRoute } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { getSSLListQueryOptions } from '@/apis/hooks';
import { ContentCard } from '@/components/page/ContentCard';
import { CopyableId } from '@/components/page/CopyableId';
import { DeleteResourceMenuItem } from '@/components/page/DeleteResourceBtn';
import { EditRowAction } from '@/components/page/EditRowAction';
import { ChipList, LabelsCell, StatusCell } from '@/components/page/ListCells';
import { ResourceList } from '@/components/page/ResourceList';
import { actionsColumn, RowActions } from '@/components/page/RowActions';
import { StatusRowAction } from '@/components/page/StatusRowAction';
import { TableTime } from '@/components/page/TableCells';
import { TableLink } from '@/components/page/TableLink';
import { ToAddPageBtn } from '@/components/page/ToAddPageBtn';
import { useResourceList } from '@/components/page/useResourceList';
import { API_SSLS } from '@/config/constant';
import { useStableColumns } from '@/hooks/useStableColumns';
import type { APISIXType } from '@/types/schema/apisix';

type Row = APISIXType['RespSSLItem'];
const helper = createDataTableColumnHelper<Row>();
const FIELDS = ['label'] as const;
const UPDATED = (row: Row) =>
  (row.value as { update_time?: number }).update_time;

const SSLList = () => {
  const { t } = useTranslation();
  const list = useResourceList({
    fields: FIELDS,
    queryOptions: getSSLListQueryOptions,
  });

  const columns = useStableColumns([
    helper.display({
      id: 'id',
      header: 'ID',
      cell: ({ row }) => (
        <CopyableId value={row.original.value.id}>
          <TableLink
            to="/ssls/$id"
            params={{ id: row.original.value.id }}
            title={row.original.value.id}
          >
            {row.original.value.id}
          </TableLink>
        </CopyableId>
      ),
    }),
    helper.display({
      id: 'sni',
      header: 'SNI',
      meta: { className: 'w-64' },
      cell: ({ row }) => {
        const { sni, snis } = row.original.value;
        return <ChipList values={sni ? [sni] : (snis ?? [])} />;
      },
    }),
    helper.display({
      id: 'status',
      header: t('form.basic.status'),
      meta: { className: 'w-28' },
      cell: ({ row }) => <StatusCell status={row.original.value.status} />,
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
            to="/ssls/$id"
            params={{ id: row.original.value.id }}
          />
          <StatusRowAction
            name={t('ssls.singular')}
            target={row.original.value.id}
            api={`${API_SSLS}/${row.original.value.id}`}
            status={row.original.value.status}
            onSuccess={list.retry}
          />
          <DeleteResourceMenuItem
            name={t('ssls.singular')}
            target={row.original.value.id}
            api={`${API_SSLS}/${row.original.value.id}`}
            onSuccess={list.afterDelete}
          />
        </RowActions>
      ),
    }),
  ]);

  return (
    <ResourceList
      className="[&_table]:min-w-[940px]"
      list={list}
      columns={columns}
      getRowId={(row) => row.value.id}
      deleteTarget={(row) => ({
        name: row.value.id,
        api: `${API_SSLS}/${row.value.id}`,
      })}
      resource="ssls"
      add={
        <ToAddPageBtn
          to="/ssls/add"
          label={t('info.add.title', { name: t('ssls.singular') })}
        />
      }
    />
  );
};

function RouteComponent() {
  const { t } = useTranslation();
  return (
    <ContentCard
      title={t('sources.ssls')}
      description={t('sourceDescriptions.ssls')}
    >
      <SSLList />
    </ContentCard>
  );
}

export const Route = createFileRoute('/ssls/')({
  component: RouteComponent,
});
