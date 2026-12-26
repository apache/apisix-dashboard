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
import {
  createFileRoute,
  useNavigate,
  useParams,
} from '@tanstack/react-router';
import { Suspense } from 'react';
import { useTranslation } from 'react-i18next';

import { getSSLQueryOptions } from '@/apis/hooks';
import { genDetailErrorComponent } from '@/components/page/DetailNotFound';
import { FormPage } from '@/components/page/FormPage';
import {
  ResourceActions,
  ResourceMeta,
} from '@/components/page/ResourceHeader';
import { SSLEditForm } from '@/components/page-slice/ssls/SSLEditForm';
import { API_SSLS } from '@/config/constant';
import { resourceParams } from '@/utils/resource-params';

function RouteComponent() {
  const { t } = useTranslation();
  const { id } = useParams({ from: '/ssls/$id' });
  const navigate = useNavigate();
  const { data } = useQuery(getSSLQueryOptions(id));
  return (
    <FormPage
      resource="ssls"
      title={t('info.edit.title', { name: t('ssls.singular') })}
      back={{ to: '/ssls' }}
      meta={<ResourceMeta id={id} record={data?.value} />}
      actions={
        data && (
          <ResourceActions
            resource="ssls"
            id={id}
            deleteApi={`${API_SSLS}/${id}`}
            onDeleted={() => navigate({ to: '/ssls', ignoreBlocker: true })}
          />
        )
      }
    >
      <Suspense fallback={<Skeleton className="mt-4 h-[400px]" />}>
        <SSLEditForm key={id} id={id} />
      </Suspense>
    </FormPage>
  );
}

export const Route = createFileRoute('/ssls/$id')({
  params: resourceParams('id'),
  component: RouteComponent,
  errorComponent: genDetailErrorComponent({
    idParam: 'id',
    resource: 'ssls',
    to: '/ssls',
  }),
});
