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
import { toast } from '@api7/ui-components';
import { useMutation } from '@tanstack/react-query';
import { createFileRoute, useRouter } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import type { z } from 'zod';

import { postServiceReq, type ServicePostType } from '@/apis/services';
import { useAppForm } from '@/components/form';
import { FormActions, FormCancelBtn } from '@/components/form/FormActions';
import { FormPartService } from '@/components/form-slice/FormPartService';
import { ServicePostSchema } from '@/components/form-slice/FormPartService/schema';
import type { UpstreamFormValues } from '@/components/form-slice/FormPartUpstream/schema';
import {
  produceRmDisabledChecksOfNested,
  produceRmEmptyUpstreamFields,
  withUpstreamDefaults,
} from '@/components/form-slice/FormPartUpstream/util';
import { FormTOCBox } from '@/components/form-slice/FormSection';
import { ContentCard } from '@/components/page/ContentCard';
import { StepHeader } from '@/components/page/ResourcePage';
import { req } from '@/config/req';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { produceRmUpstreamWhenHas } from '@/utils/form-producer';
import { pipeProduce } from '@/utils/producer';

type ServiceFormValues = Omit<z.input<typeof ServicePostSchema>, 'upstream'> & {
  upstream?: UpstreamFormValues;
};

const ServiceAddForm = () => {
  const { t } = useTranslation();
  const router = useRouter();

  const postService = useMutation({
    mutationFn: (d: ServicePostType) =>
      postServiceReq(
        req,
        pipeProduce(
          produceRmUpstreamWhenHas('upstream_id'),
          produceRmEmptyUpstreamFields
        )(d) as ServicePostType
      ),
    async onSuccess(res) {
      toast.success(t('info.add.success', { name: t('services.singular') }));
      bypass();
      await router.navigate({
        to: '/services/detail/$id',
        params: { id: res.data.value.id },
      });
    },
  });

  const form = useAppForm({
    defaultValues: {
      upstream: withUpstreamDefaults({
        __checksEnabled: false,
        __checksPassiveEnabled: false,
      }),
    } as ServiceFormValues,
    validators: { onChange: ServicePostSchema },
    onSubmit: async ({ value }) => {
      await postService.mutateAsync(
        ServicePostSchema.parse(produceRmDisabledChecksOfNested(value))
      );
    },
  });
  const { bypass } = useUnsavedChangesGuard(form);

  return (
    <form.AppForm>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void form.handleSubmit();
        }}
      >
        <FormPartService
          form={form}
          fields={{
            name: 'name',
            desc: 'desc',
            labels: 'labels',
            enable_websocket: 'enable_websocket',
            script: 'script',
            hosts: 'hosts',
            upstream_id: 'upstream_id',
            upstream: 'upstream',
            plugins: 'plugins',
          }}
        />
        <FormActions>
          <form.SubmitButton>{t('form.btn.add')}</form.SubmitButton>
          <FormCancelBtn to="/services" />
        </FormActions>
      </form>
    </form.AppForm>
  );
};

function RouteComponent() {
  const { t } = useTranslation();
  return (
    <ContentCard>
      <StepHeader
        resource="services"
        back={{ to: '/services' }}
        title={t('info.add.title', { name: t('services.singular') })}
      />
      <FormTOCBox>
        <ServiceAddForm />
      </FormTOCBox>
    </ContentCard>
  );
}

export const Route = createFileRoute('/services/add')({
  component: RouteComponent,
});
