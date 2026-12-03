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
import { useTranslation } from 'react-i18next';
import { type z } from 'zod';

import { putConsumerReq } from '@/apis/consumers';
import { useAppForm } from '@/components/form';
import { FormActions, FormCancelBtn } from '@/components/form/FormActions';
import { SaveError } from '@/components/form/SaveError';
import { FormPartConsumer } from '@/components/form-slice/FormPartConsumer';
import { AddDrawer } from '@/components/page/ResourceDrawer';
import { req } from '@/config/req';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { APISIX, type APISIXType } from '@/types/schema/apisix';
import { pipeProduce } from '@/utils/producer';

type ConsumerFormValues = z.input<typeof APISIX.ConsumerPut>;

const consumerFields = {
  username: 'username',
  desc: 'desc',
  labels: 'labels',
  group_id: 'group_id',
  plugins: 'plugins',
} as const;

const ConsumerAddForm = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const form = useAppForm({
    defaultValues: {} as ConsumerFormValues,
    validators: { onChange: APISIX.ConsumerPut },
    onSubmit: async ({ value }) => {
      await putConsumer.mutateAsync(
        pipeProduce()(APISIX.ConsumerPut.parse(value))
      );
    },
  });
  const { bypass } = useUnsavedChangesGuard(form);

  const putConsumer = useMutation({
    mutationFn: (d: APISIXType['ConsumerPut']) => putConsumerReq(req, d),
    async onSuccess() {
      toast.success(t('info.add.success', { name: t('consumers.singular') }));
      bypass();
      await queryClient.invalidateQueries({ queryKey: ['consumers'] });
      await navigate({ to: '/consumers', search: true });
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
        <SaveError error={putConsumer.error} />
        <FormPartConsumer form={form} fields={consumerFields} />
        <FormActions>
          <FormCancelBtn to="/consumers" />
          <form.SubmitButton>{t('form.btn.add')}</form.SubmitButton>
        </FormActions>
      </form>
    </form.AppForm>
  );
};

function RouteComponent() {
  return (
    <AddDrawer resource="consumers" list={{ to: '/consumers' }}>
      <ConsumerAddForm />
    </AddDrawer>
  );
}

export const Route = createFileRoute('/consumers/add')({
  component: RouteComponent,
});
