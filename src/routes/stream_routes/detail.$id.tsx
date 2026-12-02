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

import { getStreamRouteQueryOptions } from '@/apis/hooks';
import { putStreamRouteReq } from '@/apis/stream_routes';
import { useAppForm } from '@/components/form';
import { FormActions, FormCancelButton } from '@/components/form/FormActions';
import { FormPartStreamRoute } from '@/components/form-slice/FormPartStreamRoute';
import { streamRouteFields } from '@/components/form-slice/FormPartStreamRoute/fields';
import { produceStreamRoute } from '@/components/form-slice/FormPartStreamRoute/util';
import type { UpstreamFormValues } from '@/components/form-slice/FormPartUpstream/schema';
import {
  produceRmDisabledChecksOfNested,
  toNestedUpstreamForm,
} from '@/components/form-slice/FormPartUpstream/util';
import { FormTOCBox } from '@/components/form-slice/FormSection';
import { FormSectionGeneral } from '@/components/form-slice/FormSectionGeneral';
import { DeleteResourceBtn } from '@/components/page/DeleteResourceBtn';
import { genDetailErrorComponent } from '@/components/page/DetailNotFound';
import PageHeader from '@/components/page/PageHeader';
import { StreamRoutesErrorComponent } from '@/components/page-slice/stream_routes/ErrorComponent';
import { API_STREAM_ROUTES } from '@/config/constant';
import { req } from '@/config/req';
import { useEditCancelGuard } from '@/hooks/useEditCancelGuard';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { APISIX, type APISIXType } from '@/types/schema/apisix';

type Props = {
  readOnly: boolean;
  setReadOnly: (v: boolean) => void;
  id: string;
  /** Keeps the service id read only in edit mode too. */
  serviceIdReadOnly?: boolean;
};

type StreamRouteDetailValues = Omit<
  z.input<typeof APISIX.StreamRoute>,
  'upstream'
> & { upstream?: UpstreamFormValues };

// A stored stream route is loaded as it is, without defaults, so that saving
// it without a change sends back what was stored.
const toFormValues = (route: APISIXType['StreamRoute']) =>
  toNestedUpstreamForm(route) as unknown as StreamRouteDetailValues;

const StreamRouteDetailForm = (props: Props) => {
  const { readOnly, setReadOnly, id, serviceIdReadOnly } = props;
  const { t } = useTranslation();

  const streamRouteQuery = useSuspenseQuery(getStreamRouteQueryOptions(id));
  const { data: streamRouteData, refetch } = streamRouteQuery;

  const putStreamRoute = useMutation({
    mutationFn: (d: APISIXType['StreamRoute']) =>
      putStreamRouteReq(req, produceStreamRoute(d)),
    async onSuccess() {
      toast.success(t('info.edit.success', { name: t('streamRoutes.singular') }));
      await refetch();
      setReadOnly(true);
    },
  });

  const form = useAppForm({
    defaultValues: toFormValues(streamRouteData.value),
    validators: { onChange: APISIX.StreamRoute },
    onSubmit: async ({ value }) => {
      await putStreamRoute.mutateAsync(
        APISIX.StreamRoute.parse(produceRmDisabledChecksOfNested(value))
      );
    },
  });

  // Saved data becomes the reference the unsaved changes guard compares to.
  useEffect(() => {
    form.reset(toFormValues(streamRouteData.value));
  }, [streamRouteData, form]);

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
        <FormPartStreamRoute
          form={form}
          fields={streamRouteFields}
          readOnly={readOnly}
          serviceIdReadOnly={serviceIdReadOnly}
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

type StreamRouteDetailProps = Pick<Props, 'id' | 'serviceIdReadOnly'> & {
  onDeleteSuccess: () => void;
};

export const StreamRouteDetail = (props: StreamRouteDetailProps) => {
  const { id, onDeleteSuccess, serviceIdReadOnly } = props;
  const { t } = useTranslation();
  const [readOnly, setReadOnly] = useBoolean(true);

  return (
    <>
      <PageHeader
        title={t('info.edit.title', { name: t('streamRoutes.singular') })}
        {...(readOnly && {
          title: t('info.detail.titleWithId', {
            name: t('streamRoutes.singular'),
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
                name={t('streamRoutes.singular')}
                target={id}
                api={`${API_STREAM_ROUTES}/${id}`}
                onSuccess={onDeleteSuccess}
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
          <StreamRouteDetailForm
            readOnly={readOnly}
            setReadOnly={setReadOnly}
            id={id}
            serviceIdReadOnly={serviceIdReadOnly}
          />
        </FormTOCBox>
      </Suspense>
    </>
  );
};

function RouteComponent() {
  const { id } = useParams({ from: '/stream_routes/detail/$id' });
  const navigate = useNavigate();
  return (
    <StreamRouteDetail
      id={id}
      onDeleteSuccess={() => navigate({ to: '/stream_routes' })}
    />
  );
}

export const Route = createFileRoute('/stream_routes/detail/$id')({
  component: RouteComponent,
  errorComponent: genDetailErrorComponent({
    idParam: 'id',
    resource: 'streamRoutes',
    to: '/stream_routes',
    // 400 = stream mode disabled on the gateway; that hint must survive.
    fallback: StreamRoutesErrorComponent,
  }),
});
