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
import { Badge } from '@api7/ui-components';
import { createDataTableColumnHelper } from '@api7/ui-components/data-table';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { getRouteListQueryOptions } from '@/apis/hooks';
import { DeleteResourceMenuItem } from '@/components/page/DeleteResourceBtn';
import {
  ChipList,
  IdentityCell,
  LabelsCell,
  StatusCell,
} from '@/components/page/ListCells';
import { ResourceList } from '@/components/page/ResourceList';
import { RouteTestDrawer } from '@/components/page/RouteTestDrawer';
import {
  actionsColumn,
  RowAction,
  RowActions,
} from '@/components/page/RowActions';
import { StatusRowAction } from '@/components/page/StatusRowAction';
import { TableTime } from '@/components/page/TableCells';
import { ToAddPageBtn } from '@/components/page/ToAddPageBtn';
import { useResourceList } from '@/components/page/useResourceList';
import { API_ROUTES } from '@/config/constant';
import { useStableColumns } from '@/hooks/useStableColumns';
import type { APISIXType } from '@/types/schema/apisix';
import type { SearchField } from '@/utils/list-search';
import type { ListPageKeys } from '@/utils/listPageKeys';

type Row = APISIXType['RespRouteItem'];
const helper = createDataTableColumnHelper<Row>();

export type RouteListProps = {
  routeKey: Extract<ListPageKeys, '/routes/' | '/services/$id/routes/'>;
  /** The service of the tab that shows the list. */
  serviceId?: string;
  /** Opens a route for editing. */
  onEdit: (id: string) => void;
  /** The link to the detail page of a row, around the given text. */
  DetailLink: (props: { record: Row; text: string }) => React.ReactNode;
};

export const RouteList = (props: RouteListProps) => {
  const { routeKey, serviceId, onEdit, DetailLink } = props;
  const [test, setTest] = useState({ id: '', opened: false });
  const { t } = useTranslation();
  const fields: SearchField[] = [
    'name',
    'uri',
    'label',
    'service_id',
    'upstream_id',
  ];
  const list = useResourceList({
    // a tab of a service sets the service itself
    fields: serviceId ? fields.filter((f) => f !== 'service_id') : fields,
    fixed: serviceId ? { service_id: serviceId } : undefined,
    queryOptions: getRouteListQueryOptions,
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
    helper.display({
      id: 'uri',
      header: 'URI',
      meta: { className: 'w-52' },
      cell: ({ row }) => {
        const { uri, uris } = row.original.value;
        return <ChipList values={uri ? [uri] : (uris ?? [])} />;
      },
    }),
    helper.display({
      id: 'methods',
      header: t('list.methods'),
      meta: { className: 'w-36' },
      cell: ({ row }) => {
        const methods = row.original.value.methods ?? [];
        if (methods.length === 0) {
          return (
            <span className="text-muted-foreground">
              {t('list.allMethods')}
            </span>
          );
        }
        return (
          <div className="flex flex-wrap gap-1">
            {methods.map((method) => (
              <Badge key={method} color="blue">
                {method}
              </Badge>
            ))}
          </div>
        );
      },
    }),
    helper.display({
      id: 'status',
      header: t('form.basic.status'),
      meta: { className: 'w-24' },
      cell: ({ row }) => <StatusCell status={row.original.value.status} />,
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
          <RowAction onClick={() => onEdit(row.original.value.id)}>
            {t('form.btn.edit')}
          </RowAction>
          <RowAction
            onClick={() => setTest({ id: row.original.value.id, opened: true })}
          >
            {t('test.entry')}
          </RowAction>
          <StatusRowAction
            name={t('routes.singular')}
            target={row.original.value.name || row.original.value.id}
            api={`${API_ROUTES}/${row.original.value.id}`}
            status={row.original.value.status}
            onSuccess={list.retry}
          />
          <DeleteResourceMenuItem
            name={t('routes.singular')}
            target={row.original.value.id}
            api={`${API_ROUTES}/${row.original.value.id}`}
            onSuccess={list.afterDelete}
          />
        </RowActions>
      ),
    }),
  ]);

  return (
    <>
      <ResourceList
        className="[&_table]:min-w-[920px]"
        list={list}
        columns={columns}
        getRowId={(row) => row.value.id}
        deleteTarget={(row) => ({
          name: (row.value as { name?: string }).name || row.value.id,
          api: `${API_ROUTES}/${row.value.id}`,
        })}
        resource="routes"
        add={
          <ToAddPageBtn
            to={`${routeKey}add`}
            label={t('info.add.title', { name: t('routes.singular') })}
          />
        }
      />
      {test.id && (
        <RouteTestDrawer
          key={test.id}
          id={test.id}
          opened={test.opened}
          onClose={() => setTest((v) => ({ ...v, opened: false }))}
        />
      )}
    </>
  );
};
