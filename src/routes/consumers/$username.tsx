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
  useNavigate,
  useParams,
} from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { getConsumerQueryOptions } from '@/apis/hooks';
import { genDetailErrorComponent } from '@/components/page/DetailNotFound';
import { ParentResourceFrame } from '@/components/page/ParentResourceFrame';
import { Tabs } from '@/components/page/Tabs';
import { API_CONSUMERS } from '@/config/constant';
import { queryClient } from '@/config/global';
import { isNotFoundError } from '@/utils/error';
import { resourceParams } from '@/utils/resource-params';

function RouteComponent() {
  const { t } = useTranslation();
  const { username } = useParams({ from: '/consumers/$username' });
  const navigate = useNavigate();
  const { data, error } = useQuery(getConsumerQueryOptions(username));

  return (
    <ParentResourceFrame
      key={username}
      resource="consumers"
      id={username}
      record={data?.value}
      missing={isNotFoundError(error)}
      name={username}
      back={{ to: '/consumers' }}
      home={{ to: '/consumers/$username', params: { username } }}
      tabRouteIds={[
        '/consumers/$username/',
        '/consumers/$username/credentials',
        '/consumers/$username/edit',
      ]}
      tabs={
        <Tabs
          items={[{ value: 'credentials', label: t('sources.credentials') }]}
          value="credentials"
        />
      }
      onEdit={() =>
        void navigate({
          to: '/consumers/$username/edit',
          params: { username },
        })
      }
      deleteApi={`${API_CONSUMERS}/${username}`}
      onDeleted={() => navigate({ to: '/consumers' })}
    >
      <Outlet />
    </ParentResourceFrame>
  );
}

export const Route = createFileRoute('/consumers/$username')({
  params: resourceParams('username'),
  component: RouteComponent,
  loader: ({ params }) =>
    queryClient.ensureQueryData(getConsumerQueryOptions(params.username)),
  errorComponent: genDetailErrorComponent({
    idParam: 'username',
    resource: 'consumers',
    to: '/consumers',
  }),
});
