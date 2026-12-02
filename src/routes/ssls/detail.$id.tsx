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

import { getSSLQueryOptions } from '@/apis/hooks';
import { putSSLReq } from '@/apis/ssls';
import { useAppForm } from '@/components/form';
import { FormActions, FormCancelButton } from '@/components/form/FormActions';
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
import { FormTOCBox } from '@/components/form-slice/FormSection';
import { FormSectionGeneral } from '@/components/form-slice/FormSectionGeneral';
import { DeleteResourceBtn } from '@/components/page/DeleteResourceBtn';
import { genDetailErrorComponent } from '@/components/page/DetailNotFound';
import PageHeader from '@/components/page/PageHeader';
import { API_SSLS } from '@/config/constant';
import { req } from '@/config/req';
import { useEditCancelGuard } from '@/hooks/useEditCancelGuard';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { pipeProduce } from '@/utils/producer';

type Props = {
  readOnly: boolean;
  setReadOnly: (v: boolean) => void;
};

const SSLDetailForm = (props: Props & { id: string }) => {
  const { id, readOnly, setReadOnly } = props;
  const { t } = useTranslation();
  const {
    data: { value: sslData },
    refetch,
  } = useSuspenseQuery(getSSLQueryOptions(id));

  const putSSL = useMutation({
    mutationFn: (d: SSLPutType) => putSSLReq(req, pipeProduce()(d)),
    async onSuccess() {
      toast.success(t('info.edit.success', { name: t('ssls.singular') }));
      await refetch();
      setReadOnly(true);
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
        <FormPartSSL form={form} fields={sslFields} readOnly={readOnly} />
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
  const { id } = useParams({ from: '/ssls/detail/$id' });
  const [readOnly, setReadOnly] = useBoolean(true);
  const navigate = useNavigate();

  return (
    <>
      <PageHeader
        title={t('info.edit.title', { name: t('ssls.singular') })}
        {...(readOnly && {
          title: t('info.detail.titleWithId', {
            name: t('ssls.singular'),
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
                name={t('ssls.singular')}
                target={id}
                api={`${API_SSLS}/${id}`}
                onSuccess={() => navigate({ to: '/ssls' })}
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
          <SSLDetailForm
            id={id}
            readOnly={readOnly}
            setReadOnly={setReadOnly}
          />
        </FormTOCBox>
      </Suspense>
    </>
  );
}

export const Route = createFileRoute('/ssls/detail/$id')({
  component: RouteComponent,
  errorComponent: genDetailErrorComponent({
    idParam: 'id',
    resource: 'ssls',
    to: '/ssls',
  }),
});
