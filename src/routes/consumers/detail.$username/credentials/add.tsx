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
import { createFileRoute, useParams, useRouter } from '@tanstack/react-router';
import { nanoid } from 'nanoid';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { z } from 'zod';

import { putCredentialReq } from '@/apis/credentials';
import { useAppForm } from '@/components/form';
import { FormActions, FormCancelBtn } from '@/components/form/FormActions';
import { FormPartCredential } from '@/components/form-slice/FormPartCredential';
import { FormTOCBox } from '@/components/form-slice/FormSection';
import { FormSectionGeneral } from '@/components/form-slice/FormSectionGeneral';
import { StepHeader } from '@/components/page/ResourcePage';
import { req } from '@/config/req';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { APISIX, type APISIXType } from '@/types/schema/apisix';
import { pipeProduce } from '@/utils/producer';

type CredentialFormValues = z.input<typeof APISIX.CredentialPut>;

const CredentialAddForm = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const { username } = useParams({
    from: '/consumers/detail/$username/credentials/add',
  });
  const [id] = useState(() => nanoid());

  const form = useAppForm({
    defaultValues: { id } as CredentialFormValues,
    validators: { onChange: APISIX.CredentialPut },
    onSubmit: async ({ value }) => {
      await putCredential.mutateAsync(APISIX.CredentialPut.parse(value));
    },
  });
  const { bypass } = useUnsavedChangesGuard(form);

  const putCredential = useMutation({
    mutationFn: (d: APISIXType['CredentialPut']) =>
      putCredentialReq(req, pipeProduce()({ ...d, username })),
    async onSuccess(_, res) {
      toast.success(
        t('info.add.success', {
          name: t('credentials.singular'),
        })
      );
      bypass();
      await router.navigate({
        to: '/consumers/detail/$username/credentials/detail/$id',
        params: { username, id: res.id },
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
        <FormPartCredential
          form={form}
          fields={{ desc: 'desc', labels: 'labels', plugins: 'plugins' }}
        />
        <FormActions>
          <form.SubmitButton>{t('form.btn.add')}</form.SubmitButton>
          <FormCancelBtn
            to="/consumers/detail/$username/credentials"
            params={{ username }}
          />
        </FormActions>
      </form>
    </form.AppForm>
  );
};

function RouteComponent() {
  const { t } = useTranslation();
  const { username } = useParams({
    from: '/consumers/detail/$username/credentials/add',
  });
  return (
    <>
      <StepHeader
        resource="credentials"
        back={{
          to: '/consumers/detail/$username/credentials',
          params: { username },
        }}
        title={t('info.add.title', {
          name: t('credentials.singular'),
        })}
      />
      <FormTOCBox>
        <CredentialAddForm />
      </FormTOCBox>
    </>
  );
}

export const Route = createFileRoute(
  '/consumers/detail/$username/credentials/add'
)({
  component: RouteComponent,
});
