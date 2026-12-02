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

import { postSSLReq } from '@/apis/ssls';
import { useAppForm } from '@/components/form';
import { FormActions, FormCancelBtn } from '@/components/form/FormActions';
import { FormPartSSL } from '@/components/form-slice/FormPartSSL';
import { sslFields } from '@/components/form-slice/FormPartSSL/fields';
import {
  SSLPostSchema,
  type SSLPostType,
} from '@/components/form-slice/FormPartSSL/schema';
import {
  produceRmDisabledClient,
  type SSLFormValues,
} from '@/components/form-slice/FormPartSSL/util';
import { FormTOCBox } from '@/components/form-slice/FormSection';
import { ContentCard } from '@/components/page/ContentCard';
import { StepHeader } from '@/components/page/ResourcePage';
import { queryClient } from '@/config/global';
import { req } from '@/config/req';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { pipeProduce } from '@/utils/producer';

const SSLAddForm = () => {
  const { t } = useTranslation();
  const router = useRouter();

  const postSSL = useMutation({
    mutationFn: (d: SSLPostType) => postSSLReq(req, pipeProduce()(d)),
    async onSuccess() {
      toast.success(t('info.add.success', { name: t('ssls.singular') }));
      // Invalidate SSLs list query to refetch fresh data
      await queryClient.invalidateQueries({ queryKey: ['ssls'] });
      bypass();
      await router.navigate({
        to: '/ssls',
      });
    },
  });

  const form = useAppForm({
    defaultValues: {
      status: 1,
      type: 'server',
      certs: [],
      keys: [],
    } as SSLFormValues,
    // The lists of the form are always arrays, which the schema does not
    // require, so its input type is wider than the values of the form.
    validators: { onChange: SSLPostSchema as never },
    onSubmit: async ({ value }) => {
      await postSSL.mutateAsync(
        SSLPostSchema.parse(produceRmDisabledClient(value))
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
        <FormPartSSL form={form} fields={sslFields} />
        <FormActions>
          <form.SubmitButton>{t('form.btn.add')}</form.SubmitButton>
          <FormCancelBtn to="/ssls" />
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
        resource="ssls"
        back={{ to: '/ssls' }}
        title={t('info.add.title', { name: t('ssls.singular') })}
      />
      <FormTOCBox>
        <SSLAddForm />
      </FormTOCBox>
    </ContentCard>
  );
}

export const Route = createFileRoute('/ssls/add')({
  component: RouteComponent,
});
