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
import { createFileRoute, useParams } from '@tanstack/react-router';
import { Suspense } from 'react';
import { useTranslation } from 'react-i18next';

import { genDetailErrorComponent } from '@/components/page/DetailNotFound';
import { FormPage } from '@/components/page/FormPage';
import { ServiceEditForm } from '@/components/page-slice/services/ServiceEditForm';

function RouteComponent() {
  const { t } = useTranslation();
  const { id } = useParams({ from: '/services/$id_/edit' });
  const back = { to: '/services/$id', params: { id } } as const;
  return (
    <FormPage
      resource="services"
      title={t('info.edit.title', { name: t('services.singular') })}
      back={back}
    >
      <Suspense fallback={<Skeleton className="mt-4 h-[400px]" />}>
        <ServiceEditForm key={id} id={id} section="basic" leaveTo={back} />
      </Suspense>
    </FormPage>
  );
}

export const Route = createFileRoute('/services/$id_/edit')({
  component: RouteComponent,
  errorComponent: genDetailErrorComponent({
    idParam: 'id',
    resource: 'services',
    to: '/services',
  }),
});
