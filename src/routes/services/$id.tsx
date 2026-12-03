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

import { useQuery } from '@tanstack/react-query';
import {
  createFileRoute,
  Outlet,
  useLocation,
  useNavigate,
  useParams,
} from '@tanstack/react-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { getServiceQueryOptions } from '@/apis/hooks';
import { genDetailErrorComponent } from '@/components/page/DetailNotFound';
import { ParentResourceFrame } from '@/components/page/ParentResourceFrame';
import { Tabs, type TabsItem } from '@/components/page/Tabs';
import { API_SERVICES } from '@/config/constant';
import { isNotFoundError } from '@/utils/error';

const defaultTab = 'routes';
export const DetailTabs = () => {
  const { t } = useTranslation();
  const { id } = useParams({ strict: false });
  const navigate = useNavigate();
  const pathname = useLocation({
    select: (location) => location.pathname,
  });

  const items = useMemo(
    (): TabsItem[] => [
      {
        value: 'routes',
        label: t('sources.routes'),
      },
      {
        value: 'stream_routes',
        label: t('sources.streamRoutes'),
      },
      {
        value: 'upstream',
        label: t('upstreams.singular'),
      },
      {
        value: 'plugins',
        label: t('form.plugins.label'),
      },
    ],
    [t]
  );
  return (
    <Tabs
      items={items}
      // the segment after the id of the service names the tab
      value={pathname.split('/')[3] || defaultTab}
      onChange={(v) => {
        navigate({
          to: `/services/$id/${v as 'routes'}`,
          params: { id: id as string },
        });
      }}
    />
  );
};

function RouteComponent() {
  const { id } = useParams({ from: '/services/$id' });
  const navigate = useNavigate();
  const { data, error } = useQuery(getServiceQueryOptions(id));
  if (isNotFoundError(error)) throw error;

  return (
    <ParentResourceFrame
      key={id}
      resource="services"
      id={id}
      record={data?.value}
      back={{ to: '/services' }}
      home={{ to: '/services/$id', params: { id } }}
      onEdit={() => void navigate({ to: '/services/$id/edit', params: { id } })}
      tabRouteIds={[
        '/services/$id/',
        '/services/$id/routes',
        '/services/$id/stream_routes',
        '/services/$id/upstream',
        '/services/$id/plugins',
      ]}
      tabs={<DetailTabs />}
      deleteApi={`${API_SERVICES}/${id}`}
      onDeleted={() => navigate({ to: '/services' })}
    >
      <Outlet />
    </ParentResourceFrame>
  );
}

export const Route = createFileRoute('/services/$id')({
  component: RouteComponent,
  errorComponent: genDetailErrorComponent({
    idParam: 'id',
    resource: 'services',
    to: '/services',
  }),
});
