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
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { type z } from 'zod';

import { putConsumerReq } from '@/apis/consumers';
import { getConsumerQueryOptions } from '@/apis/hooks';
import { useAppForm } from '@/components/form';
import {
  FormActions,
  FormCancelBtn,
  type FormCancelBtnProps,
} from '@/components/form/FormActions';
import { SaveError } from '@/components/form/SaveError';
import { FormPartConsumer } from '@/components/form-slice/FormPartConsumer';
import { req } from '@/config/req';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { APISIX, type APISIXType } from '@/types/schema/apisix';
import { pipeProduce } from '@/utils/producer';

// The loaded value carries the timestamps, which the submit schema drops.
type ConsumerFormValues = z.input<typeof APISIX.Consumer>;

const consumerFields = {
  username: 'username',
  desc: 'desc',
  labels: 'labels',
  group_id: 'group_id',
  plugins: 'plugins',
} as const;

export const ConsumerEditForm = ({
  username,
  list,
  done,
}: {
  username: string;
  /** The page that the consumer is edited over. */
  list: FormCancelBtnProps;
  done: () => Promise<void>;
}) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const consumerQuery = useSuspenseQuery(getConsumerQueryOptions(username));
  const { data: consumerData, refetch } = consumerQuery;

  const form = useAppForm({
    defaultValues: consumerData.value as ConsumerFormValues,
    validators: { onChange: APISIX.Consumer },
    onSubmit: async ({ value }) => {
      await putConsumer.mutateAsync(
        pipeProduce()(APISIX.ConsumerPut.parse(value))
      );
    },
  });

  // Saved data becomes the reference the unsaved changes guard compares to.
  useEffect(() => {
    form.reset(consumerData.value as ConsumerFormValues);
  }, [consumerData, form]);

  const putConsumer = useMutation({
    mutationFn: (d: APISIXType['ConsumerPut']) => putConsumerReq(req, d),
    async onSuccess() {
      toast.success(t('info.edit.success', { name: t('consumers.singular') }));
      bypass();
      await queryClient.invalidateQueries({ queryKey: ['consumers'] });
      await refetch();
      await done();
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
        <SaveError error={putConsumer.error} />
        <FormPartConsumer
          form={form}
          fields={consumerFields}
          readOnlyUsername
        />
        <FormActions>
          <FormCancelBtn {...list} />
          <form.SubmitButton>{t('form.btn.save')}</form.SubmitButton>
        </FormActions>
      </form>
    </form.AppForm>
  );
};
