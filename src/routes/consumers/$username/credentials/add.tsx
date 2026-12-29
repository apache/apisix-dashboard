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
import {
  createFileRoute,
  useNavigate,
  useParams,
} from '@tanstack/react-router';
import { nanoid } from 'nanoid';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type z } from 'zod';

import { putCredentialReq } from '@/apis/credentials';
import { useAppForm } from '@/components/form';
import { FormActions, FormCancelBtn } from '@/components/form/FormActions';
import { SaveError } from '@/components/form/SaveError';
import { FormPartCredential } from '@/components/form-slice/FormPartCredential';
import { FormSectionGeneral } from '@/components/form-slice/FormSectionGeneral';
import { AddDrawer } from '@/components/page/ResourceDrawer';
import { req } from '@/config/req';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { APISIX, type APISIXType } from '@/types/schema/apisix';
import { pipeProduce } from '@/utils/producer';

type CredentialFormValues = z.input<typeof APISIX.CredentialPut>;

const CredentialAddForm = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { username } = useParams({
    from: '/consumers/$username/credentials/add',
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
    async onSuccess() {
      toast.success(
        t('info.add.success', {
          name: t('credentials.singular'),
        })
      );
      bypass();
      await queryClient.invalidateQueries({ queryKey: ['credentials'] });
      await navigate({
        to: '/consumers/$username/credentials',
        params: { username },
        search: true,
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
        <SaveError error={putCredential.error} />
        <FormSectionGeneral form={form} fields={{ id: 'id' }} />
        <FormPartCredential
          form={form}
          fields={{ desc: 'desc', labels: 'labels', plugins: 'plugins' }}
        />
        <FormActions>
          <FormCancelBtn
            to="/consumers/$username/credentials"
            params={{ username }}
          />
          <form.SubmitButton>{t('form.btn.add')}</form.SubmitButton>
        </FormActions>
      </form>
    </form.AppForm>
  );
};

function RouteComponent() {
  const { username } = useParams({
    from: '/consumers/$username/credentials/add',
  });
  return (
    <AddDrawer
      resource="credentials"
      list={{ to: '/consumers/$username/credentials', params: { username } }}
    >
      <CredentialAddForm />
    </AddDrawer>
  );
}

export const Route = createFileRoute('/consumers/$username/credentials/add')({
  component: RouteComponent,
});
