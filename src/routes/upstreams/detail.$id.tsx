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
import { z } from 'zod';

import { getUpstreamQueryOptions } from '@/apis/hooks';
import { putUpstreamReq } from '@/apis/upstreams';
import { useAppForm } from '@/components/form';
import { FormActions, FormCancelButton } from '@/components/form/FormActions';
import { FormPartUpstream } from '@/components/form-slice/FormPartUpstream';
import {
  FormPartUpstreamSchema,
  type UpstreamFormValues,
} from '@/components/form-slice/FormPartUpstream/schema';
import {
  produceRmDisabledChecks,
  produceRmEmptyUpstreamFields,
  produceToUpstreamForm,
  withUpstreamDefaults,
} from '@/components/form-slice/FormPartUpstream/util';
import { FormTOCBox } from '@/components/form-slice/FormSection';
import { FormSectionGeneral } from '@/components/form-slice/FormSectionGeneral';
import { DeleteResourceBtn } from '@/components/page/DeleteResourceBtn';
import { genDetailErrorComponent } from '@/components/page/DetailNotFound';
import PageHeader from '@/components/page/PageHeader';
import { API_UPSTREAMS } from '@/config/constant';
import { req } from '@/config/req';
import { useEditCancelGuard } from '@/hooks/useEditCancelGuard';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import type { APISIXType } from '@/types/schema/apisix';
import { pipeProduce } from '@/utils/producer';

type Props = {
  readOnly: boolean;
  setReadOnly: (v: boolean) => void;
};

const FormSchema = z.object({ upstream: FormPartUpstreamSchema });
type FormValues = { upstream: UpstreamFormValues };

const toFormValues = (upstream: APISIXType['Upstream']): FormValues => ({
  upstream: produceToUpstreamForm(
    withUpstreamDefaults(upstream)
  ) as UpstreamFormValues,
});

const UpstreamDetailForm = (
  props: Props & Pick<APISIXType['Upstream'], 'id'>
) => {
  const { id, readOnly, setReadOnly } = props;
  const { t } = useTranslation();
  const {
    data: { value: upstreamData },
    refetch,
  } = useSuspenseQuery(getUpstreamQueryOptions(id));

  const putUpstream = useMutation({
    mutationFn: (d: APISIXType['Upstream']) => {
      // Merge original discovery_args into form data before processing,
      // so pipeProduce's produceCleanPreservingUserValues can restore
      // discovery_args: {} even if the field was not touched.
      const merged = {
        ...d,
        ...(upstreamData.discovery_args !== undefined &&
        !('discovery_args' in d)
          ? { discovery_args: upstreamData.discovery_args }
          : {}),
      };
      return putUpstreamReq(
        req,
        pipeProduce(produceRmEmptyUpstreamFields)(
          merged
        ) as APISIXType['Upstream']
      );
    },
    async onSuccess() {
      toast.success(t('info.edit.success', { name: t('upstreams.singular') }));
      await refetch();
      setReadOnly(true);
    },
  });

  const form = useAppForm({
    defaultValues: toFormValues(upstreamData),
    validators: { onChange: FormSchema },
    onSubmit: async ({ value }) => {
      const upstream = produceRmDisabledChecks(
        FormPartUpstreamSchema.parse(value.upstream)
      );
      await putUpstream.mutateAsync(upstream as APISIXType['Upstream']);
    },
  });

  // Saved data becomes the reference the unsaved changes guard compares to.
  useEffect(() => {
    form.reset(toFormValues(upstreamData));
  }, [form, upstreamData]);

  useUnsavedChangesGuard(form, { disabled: readOnly });
  const handleCancel = useEditCancelGuard(form, () => setReadOnly(true));

  return (
    <FormTOCBox>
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
              id: 'upstream.id',
              create_time: 'upstream.create_time',
              update_time: 'upstream.update_time',
            }}
            readOnly
          />
          <FormPartUpstream
            form={form}
            fields="upstream"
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
    </FormTOCBox>
  );
};

function RouteComponent() {
  const { t } = useTranslation();
  const { id } = useParams({ from: '/upstreams/detail/$id' });
  const [readOnly, setReadOnly] = useBoolean(true);
  const navigate = useNavigate();

  return (
    <>
      <PageHeader
        title={t('info.edit.title', { name: t('upstreams.singular') })}
        {...(readOnly && {
          title: t('info.detail.titleWithId', {
            name: t('upstreams.singular'),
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
                name={t('upstreams.singular')}
                target={id}
                api={`${API_UPSTREAMS}/${id}`}
                onSuccess={() => navigate({ to: '/upstreams' })}
              />
            </Group>
          ),
        })}
      />
      <Suspense fallback={<Skeleton className="h-[400px]" />}>
        <UpstreamDetailForm
          id={id}
          readOnly={readOnly}
          setReadOnly={setReadOnly}
        />
      </Suspense>
    </>
  );
}

export const Route = createFileRoute('/upstreams/detail/$id')({
  component: RouteComponent,
  errorComponent: genDetailErrorComponent({
    idParam: 'id',
    resource: 'upstreams',
    to: '/upstreams',
  }),
});
