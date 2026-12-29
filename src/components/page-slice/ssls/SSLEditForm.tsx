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
import { useNavigate } from '@tanstack/react-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { getSSLQueryOptions } from '@/apis/hooks';
import { putSSLReq } from '@/apis/ssls';
import { useAppForm } from '@/components/form';
import { FormActions, FormCancelBtn } from '@/components/form/FormActions';
import { SaveError } from '@/components/form/SaveError';
import { FormPartSSL } from '@/components/form-slice/FormPartSSL';
import { sslFields } from '@/components/form-slice/FormPartSSL/fields';
import {
  produceToSSLForm,
  SSLPutSchema,
  type SSLPutType,
} from '@/components/form-slice/FormPartSSL/schema';
import {
  produceRmDisabledClient,
  type SSLDetailFormValues,
} from '@/components/form-slice/FormPartSSL/util';
import { req } from '@/config/req';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { pipeProduce } from '@/utils/producer';

export const SSLEditForm = ({ id }: { id: string }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const close = () => navigate({ to: '/ssls', search: true });
  const {
    data: { value: sslData },
    refetch,
  } = useSuspenseQuery(getSSLQueryOptions(id));

  const putSSL = useMutation({
    mutationFn: (d: SSLPutType) => putSSLReq(req, pipeProduce()(d)),
    async onSuccess() {
      toast.success(t('info.edit.success', { name: t('ssls.singular') }));
      bypass();
      await queryClient.invalidateQueries({ queryKey: ['ssls'] });
      await refetch();
      await close();
    },
  });

  // A stored SSL is loaded as it is, without defaults, so that saving it
  // without a change sends back what was stored.
  const form = useAppForm({
    defaultValues: produceToSSLForm(sslData) as unknown as SSLDetailFormValues,
    // The lists of the form are always arrays, which the schema does not
    // require, so its input type is wider than the values of the form.
    validators: { onChange: SSLPutSchema as never },
    onSubmit: async ({ value }) => {
      await putSSL.mutateAsync(
        SSLPutSchema.parse(produceRmDisabledClient(value))
      );
    },
  });

  // Saved data becomes the reference the unsaved changes guard compares to.
  useEffect(() => {
    form.reset(produceToSSLForm(sslData) as unknown as SSLDetailFormValues);
  }, [sslData, form]);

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
        <SaveError error={putSSL.error} />
        <FormPartSSL form={form} fields={sslFields} />
        <FormActions>
          <FormCancelBtn to="/ssls" />
          <form.SubmitButton>{t('form.btn.save')}</form.SubmitButton>
        </FormActions>
      </form>
    </form.AppForm>
  );
};
