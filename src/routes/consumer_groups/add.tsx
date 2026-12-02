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
import { nanoid } from 'nanoid';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { z } from 'zod';

import { putConsumerGroupReq } from '@/apis/consumer_groups';
import { useAppForm } from '@/components/form';
import { FormActions, FormCancelBtn } from '@/components/form/FormActions';
import { FormPartBasic } from '@/components/form-slice/FormPartBasic';
import { FormTOCBox } from '@/components/form-slice/FormSection';
import { FormSectionGeneral } from '@/components/form-slice/FormSectionGeneral';
import { FormSectionPlugins } from '@/components/form-slice/FormSectionPlugins';
import { ContentCard } from '@/components/page/ContentCard';
import { StepHeader } from '@/components/page/ResourcePage';
import { req } from '@/config/req';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { APISIX, type APISIXType } from '@/types/schema/apisix';
import { pipeProduce } from '@/utils/producer';

type ConsumerGroupFormValues = z.input<typeof APISIX.ConsumerGroupPut>;

const ConsumerGroupAddForm = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const [id] = useState(() => nanoid());

  const form = useAppForm({
    defaultValues: { id } as ConsumerGroupFormValues,
    validators: { onChange: APISIX.ConsumerGroupPut },
    onSubmit: async ({ value }) => {
      await putConsumerGroup.mutateAsync(
        pipeProduce()(APISIX.ConsumerGroupPut.parse(value))
      );
    },
  });
  const { bypass } = useUnsavedChangesGuard(form);

  const putConsumerGroup = useMutation({
    mutationFn: (d: APISIXType['ConsumerGroupPut']) =>
      putConsumerGroupReq(req, d),
    async onSuccess(response) {
      toast.success(
        t('info.add.success', { name: t('consumerGroups.singular') })
      );
      bypass();
      await router.navigate({
        to: '/consumer_groups/detail/$id',
        params: { id: response.data.value.id },
      });
    },
  });

  return (
    <form.AppForm>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void form.handleSubmit();
        }}
      >
        <FormSectionGeneral form={form} fields={{ id: 'id' }} />
        <FormPartBasic
          form={form}
          fields={{ desc: 'desc', labels: 'labels' }}
          showName={false}
        />
        <FormSectionPlugins form={form} fields={{ plugins: 'plugins' }} />
        <FormActions>
          <form.SubmitButton>{t('form.btn.add')}</form.SubmitButton>
          <FormCancelBtn to="/consumer_groups" />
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
        resource="consumerGroups"
        back={{ to: '/consumer_groups' }}
        title={t('info.add.title', { name: t('consumerGroups.singular') })}
      />
      <FormTOCBox>
        <ConsumerGroupAddForm />
      </FormTOCBox>
    </ContentCard>
  );
}

export const Route = createFileRoute('/consumer_groups/add')({
  component: RouteComponent,
});
