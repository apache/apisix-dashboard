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
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { nanoid } from 'nanoid';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type z } from 'zod';

import { putConsumerGroupReq } from '@/apis/consumer_groups';
import { useAppForm } from '@/components/form';
import { FormActions, FormCancelBtn } from '@/components/form/FormActions';
import { SaveError } from '@/components/form/SaveError';
import { FormPartBasic } from '@/components/form-slice/FormPartBasic';
import { FormSectionGeneral } from '@/components/form-slice/FormSectionGeneral';
import { FormSectionPlugins } from '@/components/form-slice/FormSectionPlugins';
import { AddDrawer } from '@/components/page/ResourceDrawer';
import { req } from '@/config/req';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { APISIX, type APISIXType } from '@/types/schema/apisix';
import { pipeProduce } from '@/utils/producer';

type ConsumerGroupFormValues = z.input<typeof APISIX.ConsumerGroupPut>;

const ConsumerGroupAddForm = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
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
    async onSuccess() {
      toast.success(
        t('info.add.success', { name: t('consumerGroups.singular') })
      );
      bypass();
      await queryClient.invalidateQueries({ queryKey: ['consumer_groups'] });
      await navigate({ to: '/consumer_groups', search: true });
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
        <SaveError error={putConsumerGroup.error} />
        <FormSectionGeneral form={form} fields={{ id: 'id' }} />
        <FormPartBasic
          form={form}
          fields={{ desc: 'desc', labels: 'labels' }}
          showName={false}
        />
        <FormSectionPlugins form={form} fields={{ plugins: 'plugins' }} />
        <FormActions>
          <FormCancelBtn to="/consumer_groups" />
          <form.SubmitButton>{t('form.btn.add')}</form.SubmitButton>
        </FormActions>
      </form>
    </form.AppForm>
  );
};

function RouteComponent() {
  return (
    <AddDrawer resource="consumerGroups" list={{ to: '/consumer_groups' }}>
      <ConsumerGroupAddForm />
    </AddDrawer>
  );
}

export const Route = createFileRoute('/consumer_groups/add')({
  component: RouteComponent,
});
