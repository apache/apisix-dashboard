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

import { getServiceQueryOptions } from '@/apis/hooks';
import { patchServiceReq } from '@/apis/services';
import { useAppForm } from '@/components/form';
import {
  FormActions,
  FormCancelBtn,
  type FormCancelBtnProps,
  FormCancelButton,
} from '@/components/form/FormActions';
import { SaveError } from '@/components/form/SaveError';
import {
  FormPartService,
  type ServiceSection,
} from '@/components/form-slice/FormPartService';
import { req } from '@/config/req';
import { useEditCancelGuard } from '@/hooks/useEditCancelGuard';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { APISIX } from '@/types/schema/apisix';

import {
  type ServiceFormValues,
  toServicePatch,
  toServiceValues,
} from './service-values';

type ServiceEditFormProps = {
  id: string;
  section: ServiceSection;
  /**
   * Where the form has a page of its own, which saving and cancelling leave.
   * Without it the form is a tab, which stays, and cancelling drops the
   * changes.
   */
  leaveTo?: FormCancelBtnProps;
};

/**
 * A stored service, of which one section is shown. Saving changes what was
 * edited and nothing else.
 */
export const ServiceEditForm = (props: ServiceEditFormProps) => {
  const { id, section, leaveTo } = props;
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const serviceQuery = useSuspenseQuery(getServiceQueryOptions(id));
  const { data: serviceData, refetch } = serviceQuery;

  const putService = useMutation({
    mutationFn: async (values: ServiceFormValues) => {
      const patch = toServicePatch(serviceData.value, values);
      if (patch) await patchServiceReq(req, id, patch);
    },
    async onSuccess() {
      toast.success(t('info.edit.success', { name: t('services.singular') }));
      if (leaveTo) bypass();
      await queryClient.invalidateQueries({ queryKey: ['services'] });
      await refetch();
      if (leaveTo) await navigate(leaveTo);
    },
  });

  const form = useAppForm({
    defaultValues: toServiceValues(serviceData.value),
    validators: { onChange: APISIX.Service },
    onSubmit: async ({ value }) => {
      await putService.mutateAsync(value);
    },
  });

  // Saved data becomes the reference the unsaved changes guard compares to.
  useEffect(() => {
    form.reset(toServiceValues(serviceData.value));
  }, [serviceData, form]);

  const { bypass } = useUnsavedChangesGuard(form);
  const discard = useEditCancelGuard(form, () => {});

  return (
    <form.AppForm>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void form.handleSubmit();
        }}
      >
        <SaveError error={putService.error} />
        <FormPartService
          form={form}
          fields={{
            name: 'name',
            desc: 'desc',
            labels: 'labels',
            enable_websocket: 'enable_websocket',
            script: 'script',
            hosts: 'hosts',
            upstream_id: 'upstream_id',
            upstream: 'upstream',
            plugins: 'plugins',
          }}
          sections={[section]}
        />
        <FormActions>
          {leaveTo ? (
            <FormCancelBtn {...leaveTo} />
          ) : (
            <FormCancelButton onClick={() => void discard()} />
          )}
          <form.SubmitButton>{t('form.btn.save')}</form.SubmitButton>
        </FormActions>
      </form>
    </form.AppForm>
  );
};
