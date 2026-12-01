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
import { Group } from '@mantine/core';
import { useMutation } from '@tanstack/react-query';
import { createFileRoute, useRouter } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import type { z } from 'zod';

import { putConsumerReq } from '@/apis/consumers';
import { useAppForm } from '@/components/form';
import { FormCancelBtn } from '@/components/form/CancelBtn';
import { FormPartConsumer } from '@/components/form-slice/FormPartConsumer';
import { FormTOCBox } from '@/components/form-slice/FormSection';
import PageHeader from '@/components/page/PageHeader';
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
  const router = useRouter();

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
    async onSuccess(_, res) {
      toast.success(t('info.add.success', { name: t('consumers.singular') }));
      bypass();
      await router.navigate({
        to: '/consumers/detail/$username',
        params: { username: res.username },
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
        <FormPartConsumer form={form} fields={consumerFields} />
        <Group>
          <form.SubmitButton>{t('form.btn.add')}</form.SubmitButton>
          <FormCancelBtn to="/consumers" />
        </Group>
      </form>
    </form.AppForm>
  );
};

function RouteComponent() {
  const { t } = useTranslation();
  return (
    <>
      <PageHeader
        title={t('info.add.title', { name: t('consumers.singular') })}
      />
      <FormTOCBox>
        <ConsumerAddForm />
      </FormTOCBox>
    </>
  );
}

export const Route = createFileRoute('/consumers/add')({
  component: RouteComponent,
});
