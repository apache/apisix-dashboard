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
import { Button, Group } from '@mantine/core';
import { useMutation, useSuspenseQuery } from '@tanstack/react-query';
import {
  createFileRoute,
  useNavigate,
  useParams,
} from '@tanstack/react-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useBoolean } from 'react-use';
import type { z } from 'zod';

import { putConsumerReq } from '@/apis/consumers';
import { getConsumerQueryOptions } from '@/apis/hooks';
import { useAppForm } from '@/components/form';
import { FormActions, FormCancelButton } from '@/components/form/FormActions';
import { FormPartConsumer } from '@/components/form-slice/FormPartConsumer';
import { FormTOCBox } from '@/components/form-slice/FormSection';
import { FormSectionGeneral } from '@/components/form-slice/FormSectionGeneral';
import { DeleteResourceBtn } from '@/components/page/DeleteResourceBtn';
import { genDetailErrorComponent } from '@/components/page/DetailNotFound';
import PageHeader from '@/components/page/PageHeader';
import { API_CONSUMERS } from '@/config/constant';
import { req } from '@/config/req';
import { useEditCancelGuard } from '@/hooks/useEditCancelGuard';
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

type Props = {
  readOnly: boolean;
  setReadOnly: (v: boolean) => void;
};

const ConsumerDetailForm = (props: Props) => {
  const { readOnly, setReadOnly } = props;
  const { t } = useTranslation();
  const { username } = useParams({ from: '/consumers/detail/$username' });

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
      await refetch();
      setReadOnly(true);
    },
  });

  useUnsavedChangesGuard(form, { disabled: readOnly });
  const handleCancel = useEditCancelGuard(form, () => setReadOnly(true));

  return (
    <form.AppForm>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void form.handleSubmit();
        }}
      >
        <FormSectionGeneral
          form={form}
          fields={{ create_time: 'create_time', update_time: 'update_time' }}
          showID={false}
          readOnly
        />
        <FormPartConsumer
          form={form}
          fields={consumerFields}
          readOnly={readOnly}
          readOnlyUsername
        />
        {!readOnly && (
          <FormActions>
            <form.SubmitButton>{t('form.btn.save')}</form.SubmitButton>
            <FormCancelButton onClick={handleCancel} />
          </FormActions>
        )}
      </form>
    </form.AppForm>
  );
};

const ConsumerDetailTab = () => {
  const { t } = useTranslation();
  const [readOnly, setReadOnly] = useBoolean(true);
  const { username } = useParams({ from: '/consumers/detail/$username' });
  const navigate = useNavigate();

  return (
    <>
      <PageHeader
        title={t('info.edit.title', { name: t('consumers.singular') })}
        {...(readOnly && {
          title: t('info.detail.titleWithId', {
            name: t('consumers.singular'),
            id: username,
          }),
          extra: (
            <Group>
              <Button
                onClick={() => setReadOnly(false)}
                size="compact-sm"
                variant="gradient"
              >
                {t('form.btn.edit')}
              </Button>
              <DeleteResourceBtn
                mode="detail"
                name={t('consumers.singular')}
                target={username}
                api={`${API_CONSUMERS}/${username}`}
                onSuccess={() => navigate({ to: '/consumers' })}
              />
            </Group>
          ),
        })}
      />
      <FormTOCBox>
        <ConsumerDetailForm readOnly={readOnly} setReadOnly={setReadOnly} />
      </FormTOCBox>
    </>
  );
};


export const Route = createFileRoute('/consumers/detail/$username/')({
  component: ConsumerDetailTab,
  errorComponent: genDetailErrorComponent({
    idParam: 'username',
    resource: 'consumers',
    to: '/consumers',
  }),
});
