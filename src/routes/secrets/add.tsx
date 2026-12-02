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

import { putSecretReq } from '@/apis/secrets';
import { useAppForm } from '@/components/form';
import { FormActions, FormCancelBtn } from '@/components/form/FormActions';
import { FormPartSecret } from '@/components/form-slice/FormPartSecret';
import { FormTOCBox } from '@/components/form-slice/FormSection';
import { FormSectionGeneral } from '@/components/form-slice/FormSectionGeneral';
import {
  defaultManager,
  type SecretFormValues,
} from '@/components/form-slice/secret-form';
import { ContentCard } from '@/components/page/ContentCard';
import { StepHeader } from '@/components/page/ResourcePage';
import { queryClient } from '@/config/global';
import { req } from '@/config/req';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { APISIX, type APISIXType } from '@/types/schema/apisix';
import { pipeProduce } from '@/utils/producer';

const SecretAddForm = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const [id] = useState(() => nanoid());

  const form = useAppForm({
    defaultValues: { id, manager: defaultManager } as SecretFormValues,
    validators: { onChange: APISIX.Secret },
    onSubmit: async ({ value }) => {
      await putSecret.mutateAsync(APISIX.Secret.parse(value));
    },
  });
  const { bypass } = useUnsavedChangesGuard(form);

  const putSecret = useMutation({
    mutationFn: (d: APISIXType['Secret']) =>
      putSecretReq(req, pipeProduce()(d)),
    async onSuccess() {
      toast.success(t('info.add.success', { name: t('secrets.singular') }));
      // Invalidate secrets list query to refetch fresh data
      await queryClient.invalidateQueries({ queryKey: ['secrets'] });
      bypass();
      await router.navigate({
        to: '/secrets',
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
        <FormPartSecret form={form} />
        <FormActions>
          <form.SubmitButton>{t('form.btn.add')}</form.SubmitButton>
          <FormCancelBtn to="/secrets" />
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
        resource="secrets"
        back={{ to: '/secrets' }}
        title={t('info.add.title', { name: t('secrets.singular') })}
      />
      <FormTOCBox>
        <SecretAddForm />
      </FormTOCBox>
    </ContentCard>
  );
}

export const Route = createFileRoute('/secrets/add')({
  component: RouteComponent,
});
