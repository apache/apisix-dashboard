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

import { getGlobalRuleListQueryOptions } from '@/apis/hooks';
import { ContentCard } from '@/components/page/ContentCard';
import { CopyableId } from '@/components/page/CopyableId';
import { DeleteResourceMenuItem } from '@/components/page/DeleteResourceBtn';
import { ChipList } from '@/components/page/ListCells';
import { ResourceList } from '@/components/page/ResourceList';
import { actionsColumn, RowActions } from '@/components/page/RowActions';
import { TableTime } from '@/components/page/TableCells';
import { TableLink } from '@/components/page/TableLink';
import { ToAddPageBtn } from '@/components/page/ToAddPageBtn';
import { useResourceList } from '@/components/page/useResourceList';
import { API_GLOBAL_RULES } from '@/config/constant';
import { useStableColumns } from '@/hooks/useStableColumns';
import type { APISIXType } from '@/types/schema/apisix';

type Row = APISIXType['RespGlobalRuleItem'];
const helper = createDataTableColumnHelper<Row>();
const FIELDS = [] as const;
const UPDATED = (row: Row) =>
  (row.value as { update_time?: number }).update_time;

const GlobalRulesList = () => {
  const { t } = useTranslation();
  const list = useResourceList({
    fields: FIELDS,
    queryOptions: getGlobalRuleListQueryOptions,
  });

  const columns = useStableColumns([
    helper.display({
      id: 'id',
      header: 'ID',
      cell: ({ row }) => (
        <CopyableId value={row.original.value.id}>
          <TableLink
            to="/global_rules/detail/$id"
            params={{ id: row.original.value.id }}
            title={row.original.value.id}
          >
            {row.original.value.id}
          </TableLink>
        </CopyableId>
      ),
    }),
    helper.display({
      id: 'plugins',
      header: t('list.plugins'),
      cell: ({ row }) => (
        <ChipList
          values={Object.keys(row.original.value.plugins ?? {})}
          limit={3}
        />
      ),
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
          <DeleteResourceMenuItem
            name={t('globalRules.singular')}
            target={row.original.value.id}
            api={`${API_GLOBAL_RULES}/${row.original.value.id}`}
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
      resource="globalRules"
      add={
        <ToAddPageBtn
          to="/global_rules/add"
          label={t('info.add.title', { name: t('globalRules.singular') })}
        />
      }
    />
  );
};

function RouteComponent() {
  const { t } = useTranslation();
  return (
    <ContentCard title={t('sources.globalRules')}>
      <GlobalRulesList />
    </ContentCard>
  );
}

export const Route = createFileRoute('/global_rules/')({
  component: RouteComponent,
});
