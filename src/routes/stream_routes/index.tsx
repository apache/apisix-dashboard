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

import { getStreamRouteListQueryOptions } from '@/apis/hooks';
import { ContentCard } from '@/components/page/ContentCard';
import { DeleteResourceMenuItem } from '@/components/page/DeleteResourceBtn';
import { IdentityCell, LabelsCell } from '@/components/page/ListCells';
import { ResourceList } from '@/components/page/ResourceList';
import { actionsColumn, RowActions } from '@/components/page/RowActions';
import { TableText, TableTime } from '@/components/page/TableCells';
import { TableLink } from '@/components/page/TableLink';
import { ToAddPageBtn } from '@/components/page/ToAddPageBtn';
import { useResourceList } from '@/components/page/useResourceList';
import { StreamRoutesErrorComponent } from '@/components/page-slice/stream_routes/ErrorComponent';
import { API_STREAM_ROUTES } from '@/config/constant';
import { useStableColumns } from '@/hooks/useStableColumns';
import type { APISIXType } from '@/types/schema/apisix';
import type { APISIXListResponse } from '@/types/schema/apisix/type';
import type { SearchField } from '@/utils/list-search';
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
  /** The service of the tab that shows the list. */
  serviceId?: string;
  /** The link to the detail page of a row, around the given text. */
  DetailLink: (props: { record: Row; text: string }) => React.ReactNode;
};

export const StreamRouteList = (props: StreamRouteListProps) => {
  const { routeKey, serviceId, DetailLink } = props;
  const { t } = useTranslation();
  const fields: SearchField[] = ['name', 'label', 'service_id', 'upstream_id'];
  const list = useResourceList({
    // a tab of a service sets the service itself
    fields: serviceId ? fields.filter((f) => f !== 'service_id') : fields,
    fixed: serviceId ? { service_id: serviceId } : undefined,
    queryOptions: getStreamRouteListQueryOptions,
  });

  const columns = useStableColumns([
    helper.display({
      id: 'identity',
      header: t('form.basic.name'),
      cell: ({ row }) => (
        <IdentityCell
          id={row.original.value.id}
          name={row.original.value.name}
          link={(text) => <DetailLink record={row.original} text={text} />}
        />
      ),
    }),
    helper.accessor(
      ({ value }) =>
        [value.server_addr, value.server_port]
          .filter((part) => part !== undefined && part !== '')
          .join(':'),
      {
        id: 'server',
        header: t('list.server'),
        enableSorting: false,
        meta: { className: 'w-40' },
        cell: ({ getValue }) => <TableText value={getValue()} />,
      }
    ),
    helper.accessor((row) => row.value.desc, {
      id: 'desc',
      header: t('form.basic.desc'),
      enableSorting: false,
      meta: { className: 'w-48' },
      cell: ({ getValue }) => <TableText value={getValue()} />,
    }),
    helper.display({
      id: 'labels',
      header: t('form.basic.labels.title'),
      meta: { className: 'w-40' },
      cell: ({ row }) => <LabelsCell labels={row.original.value.labels} />,
    }),
    helper.accessor((row) => row.value.update_time, {
      id: 'update_time',
      header: t('form.info.update_time'),
      enableSorting: false,
      meta: { className: 'w-28' },
      cell: ({ getValue }) => <TableTime value={getValue()} />,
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
            onSuccess={list.afterDelete}
          />
        </RowActions>
      ),
    }),
  ]);

  return (
    <ResourceList
      className="[&_table]:min-w-[920px]"
      list={list}
      columns={columns}
      getRowId={(row) => row.value.id}
      deleteTarget={(row) => ({
        name: (row.value as { name?: string }).name || row.value.id,
        api: `${API_STREAM_ROUTES}/${row.value.id}`,
      })}
      resource="streamRoutes"
      add={
        <ToAddPageBtn
          to={`${routeKey}add`}
          label={t('info.add.title', { name: t('streamRoutes.singular') })}
        />
      }
    />
  );
};

function RouteComponent() {
  const { t } = useTranslation();
  return (
    <ContentCard
      title={t('sources.streamRoutes')}
      description={t('sourceDescriptions.streamRoutes')}
    >
      <StreamRouteList
        routeKey="/stream_routes/"
        DetailLink={({ record, text }) => (
          <TableLink
            to="/stream_routes/detail/$id"
            params={{ id: record.value.id }}
            title={text}
          >
            {text}
          </TableLink>
        )}
      />
    </ContentCard>
  );
}

export const Route = createFileRoute('/stream_routes/')({
  component: RouteComponent,
  errorComponent: StreamRoutesErrorComponent,
});
