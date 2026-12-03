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

import { postSSLReq } from '@/apis/ssls';
import { useAppForm } from '@/components/form';
import { FormActions, FormCancelBtn } from '@/components/form/FormActions';
import { SaveError } from '@/components/form/SaveError';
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
import { FormPage } from '@/components/page/FormPage';
import { req } from '@/config/req';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { pipeProduce } from '@/utils/producer';

const SSLAddForm = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const postSSL = useMutation({
    mutationFn: (d: SSLPostType) => postSSLReq(req, pipeProduce()(d)),
    async onSuccess() {
      toast.success(t('info.add.success', { name: t('ssls.singular') }));
      bypass();
      await queryClient.invalidateQueries({ queryKey: ['ssls'] });
      await navigate({ to: '/ssls', search: true });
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
        <SaveError error={postSSL.error} />
        <FormPartSSL form={form} fields={sslFields} />
        <FormActions>
          <FormCancelBtn to="/ssls" />
          <form.SubmitButton>{t('form.btn.add')}</form.SubmitButton>
        </FormActions>
      </form>
    </form.AppForm>
  );
};

function RouteComponent() {
  const { t } = useTranslation();
  return (
    <FormPage
      resource="ssls"
      title={t('info.add.title', { name: t('ssls.singular') })}
      back={{ to: '/ssls' }}
    >
      <SSLAddForm />
    </FormPage>
  );
}

export const Route = createFileRoute('/ssls/add')({
  component: RouteComponent,
});
