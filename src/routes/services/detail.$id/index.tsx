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
import { Skeleton, toast } from '@api7/ui-components';
import { Button, Group } from '@mantine/core';
import { useMutation, useSuspenseQuery } from '@tanstack/react-query';
import {
  createFileRoute,
  useNavigate,
  useParams,
} from '@tanstack/react-router';
import { Suspense, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useBoolean } from 'react-use';
import type { z } from 'zod';

import { getServiceQueryOptions } from '@/apis/hooks';
import { putServiceReq } from '@/apis/services';
import { useAppForm } from '@/components/form';
import { FormActions, FormCancelButton } from '@/components/form/FormActions';
import { FormPartService } from '@/components/form-slice/FormPartService';
import type { UpstreamFormValues } from '@/components/form-slice/FormPartUpstream/schema';
import {
  produceRmDisabledChecksOfNested,
  produceRmEmptyUpstreamFields,
  toNestedUpstreamForm,
} from '@/components/form-slice/FormPartUpstream/util';
import { FormTOCBox } from '@/components/form-slice/FormSection';
import { FormSectionGeneral } from '@/components/form-slice/FormSectionGeneral';
import { DeleteResourceBtn } from '@/components/page/DeleteResourceBtn';
import { genDetailErrorComponent } from '@/components/page/DetailNotFound';
import PageHeader from '@/components/page/PageHeader';
import { API_SERVICES } from '@/config/constant';
import { req } from '@/config/req';
import { useEditCancelGuard } from '@/hooks/useEditCancelGuard';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { APISIX, type APISIXType } from '@/types/schema/apisix';
import { produceRmUpstreamWhenHas } from '@/utils/form-producer';
import { pipeProduce } from '@/utils/producer';

type Props = {
  readOnly: boolean;
  setReadOnly: (v: boolean) => void;
};

type ServiceFormValues = Omit<z.input<typeof APISIX.Service>, 'upstream'> & {
  upstream?: UpstreamFormValues;
};

const toFormValues = (service: APISIXType['Service']) =>
  toNestedUpstreamForm(service) as ServiceFormValues;

const ServiceDetailForm = (props: Props) => {
  const { readOnly, setReadOnly } = props;
  const { t } = useTranslation();
  const { id } = useParams({ from: '/services/detail/$id' });

  const serviceQuery = useSuspenseQuery(getServiceQueryOptions(id));
  const { data: serviceData, refetch } = serviceQuery;

  const putService = useMutation({
    mutationFn: (d: APISIXType['Service']) =>
      putServiceReq(
        req,
        pipeProduce(
          produceRmUpstreamWhenHas('upstream_id'),
          produceRmEmptyUpstreamFields
        )(d) as APISIXType['Service']
      ),
    async onSuccess() {
      toast.success(t('info.edit.success', { name: t('services.singular') }));
      await refetch();
      setReadOnly(true);
    },
  });

  const form = useAppForm({
    defaultValues: toFormValues(serviceData.value),
    validators: { onChange: APISIX.Service },
    onSubmit: async ({ value }) => {
      await putService.mutateAsync(
        APISIX.Service.parse(produceRmDisabledChecksOfNested(value))
      );
    },
  });

  // Saved data becomes the reference the unsaved changes guard compares to.
  useEffect(() => {
    form.reset(toFormValues(serviceData.value));
  }, [serviceData, form]);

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
          fields={{
            id: 'id',
            create_time: 'create_time',
            update_time: 'update_time',
          }}
          readOnly
        />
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
          readOnly={readOnly}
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

function RouteComponent() {
  const { t } = useTranslation();
  const [readOnly, setReadOnly] = useBoolean(true);
  const { id } = useParams({ from: '/services/detail/$id' });
  const navigate = useNavigate();

  return (
    <>
      <PageHeader
        title={t('info.edit.title', { name: t('services.singular') })}
        {...(readOnly && {
          title: t('info.detail.titleWithId', {
            name: t('services.singular'),
            id,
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
                name={t('services.singular')}
                target={id}
                api={`${API_SERVICES}/${id}`}
                onSuccess={() => navigate({ to: '/services' })}
              />
            </Group>
          ),
        })}
      />
      <Suspense
        fallback={
          <FormTOCBox>
            <Skeleton className="h-[400px]" />
          </FormTOCBox>
        }
      >
        <FormTOCBox>
          <ServiceDetailForm readOnly={readOnly} setReadOnly={setReadOnly} />
        </FormTOCBox>
      </Suspense>
    </>
  );
}

export const Route = createFileRoute('/services/detail/$id/')({
  component: RouteComponent,
  errorComponent: genDetailErrorComponent({
    idParam: 'id',
    resource: 'services',
    to: '/services',
  }),
});
