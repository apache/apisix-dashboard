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
import { Skeleton } from '@api7/ui-components';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { useBoolean } from 'react-use';

import { getRouteQueryOptions } from '@/apis/hooks';
import type { FormCancelBtnProps } from '@/components/form/FormActions';
import type { RoutePostType } from '@/components/form-slice/FormPartRoute/schema';
import { FormDrawer } from '@/components/page/FormDrawer';
import {
  ResourceActions,
  ResourceMeta,
} from '@/components/page/ResourceHeader';
import { RouteTestDrawer } from '@/components/page/RouteTestDrawer';
import { RowAction } from '@/components/page/RowActions';
import { API_ROUTES } from '@/config/constant';

import { RouteAddForm } from './RouteAddForm';
import { RouteEditForm } from './RouteEditForm';

type DrawerProps = {
  list: FormCancelBtnProps;
  /** Goes back to the list. */
  close: () => Promise<void>;
};

export const RouteAddDrawer = ({
  list,
  close,
  serviceId,
}: DrawerProps & { serviceId?: string }) => {
  const { t } = useTranslation();
  return (
    <FormDrawer
      title={t('info.add.title', { name: t('routes.singular') })}
      description={t('sourceDescriptions.routes')}
      onClose={() => void close()}
    >
      <RouteAddForm
        done={close}
        cancelLink={list}
        hideService={!!serviceId}
        defaultValues={
          serviceId
            ? ({ service_id: serviceId } as Partial<RoutePostType>)
            : undefined
        }
      />
    </FormDrawer>
  );
};

export const RouteEditDrawer = ({
  id,
  list,
  close,
  hideService,
}: DrawerProps & { id: string; hideService?: boolean }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data } = useQuery(getRouteQueryOptions(id));
  const [testOpened, setTestOpened] = useBoolean(false);
  return (
    <FormDrawer
      title={t('info.edit.title', { name: t('routes.singular') })}
      description={data?.value.name || id}
      onClose={() => void close()}
      meta={<ResourceMeta id={id} record={data?.value} />}
      actions={
        data && (
          <ResourceActions
            resource="routes"
            id={id}
            deleteApi={`${API_ROUTES}/${id}`}
            onDeleted={() =>
              navigate({ ...list, search: true, ignoreBlocker: true })
            }
          >
            <RowAction onClick={() => setTestOpened(true)}>
              {t('test.entry')}
            </RowAction>
          </ResourceActions>
        )
      }
    >
      <RouteTestDrawer
        opened={testOpened}
        onClose={() => setTestOpened(false)}
        id={id}
      />
      <Suspense fallback={<Skeleton className="mt-4 h-[400px]" />}>
        <RouteEditForm
          key={id}
          id={id}
          list={list}
          done={close}
          hideService={hideService}
        />
      </Suspense>
    </FormDrawer>
  );
};
