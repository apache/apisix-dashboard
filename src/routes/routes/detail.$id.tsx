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
import { Button, Skeleton, toast } from '@api7/ui-components';
import { useMutation, useQuery, useSuspenseQuery } from '@tanstack/react-query';
import {
  createFileRoute,
  useNavigate,
  useParams,
} from '@tanstack/react-router';
import { Suspense, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useBoolean } from 'react-use';
import type { z } from 'zod';

import { getRouteQueryOptions } from '@/apis/hooks';
import { putRouteReq } from '@/apis/routes';
import { useAppForm } from '@/components/form';
import { FormActions, FormCancelButton } from '@/components/form/FormActions';
import { FormPartRoute } from '@/components/form-slice/FormPartRoute';
import { routeFields } from '@/components/form-slice/FormPartRoute/fields';
import {
  RoutePutSchema,
  type RoutePutType,
} from '@/components/form-slice/FormPartRoute/schema';
import {
  produceRoute,
  produceVarsToForm,
} from '@/components/form-slice/FormPartRoute/util';
import type { UpstreamFormValues } from '@/components/form-slice/FormPartUpstream/schema';
import {
  produceRmDisabledChecksOfNested,
  produceRmEmptyUpstreamFields,
  toNestedUpstreamForm,
} from '@/components/form-slice/FormPartUpstream/util';
import { FormTOCBox } from '@/components/form-slice/FormSection';
import type { BackTarget } from '@/components/page/BackLink';
import { ContentCard } from '@/components/page/ContentCard';
import { genDetailErrorComponent } from '@/components/page/DetailNotFound';
import { ResourcePage } from '@/components/page/ResourcePage';
import { RouteTestDrawer } from '@/components/page/RouteTestDrawer';
import { API_ROUTES } from '@/config/constant';
import { req } from '@/config/req';
import { useEditCancelGuard } from '@/hooks/useEditCancelGuard';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { type APISIXType } from '@/types/schema/apisix';
import { pipeProduce } from '@/utils/producer';

type Props = {
  readOnly: boolean;
  setReadOnly: (v: boolean) => void;
  id: string;
  /** Keeps the service id read only in edit mode too. */
  serviceIdReadOnly?: boolean;
};

type RouteDetailValues = Omit<z.input<typeof RoutePutSchema>, 'upstream'> & {
  upstream?: UpstreamFormValues;
};

// A stored route is loaded as it is, without defaults, so that saving it
// without a change sends back what was stored.
const toFormValues = (route: APISIXType['Route']) =>
  produceVarsToForm(
    toNestedUpstreamForm(route) as unknown as Parameters<
      typeof produceVarsToForm
    >[0]
  ) as unknown as RouteDetailValues;

const RouteDetailForm = (props: Props) => {
  const { readOnly, setReadOnly, id, serviceIdReadOnly } = props;
  const { t } = useTranslation();

  const routeQuery = useSuspenseQuery(getRouteQueryOptions(id));
  const { data: routeData, refetch } = routeQuery;

  const putRoute = useMutation({
    mutationFn: (d: RoutePutType) =>
      putRouteReq(
        req,
        pipeProduce(
          produceRmEmptyUpstreamFields,
          produceRoute
        )(d) as APISIXType['Route']
      ),
    async onSuccess() {
      toast.success(t('info.edit.success', { name: t('routes.singular') }));
      await refetch();
      setReadOnly(true);
    },
  });

  const form = useAppForm({
    defaultValues: toFormValues(routeData.value),
    validators: { onChange: RoutePutSchema },
    onSubmit: async ({ value }) => {
      await putRoute.mutateAsync(
        RoutePutSchema.parse(produceRmDisabledChecksOfNested(value))
      );
    },
  });

  // Saved data becomes the reference the unsaved changes guard compares to.
  useEffect(() => {
    form.reset(toFormValues(routeData.value));
  }, [routeData, form]);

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
        <FormPartRoute
          form={form}
          fields={routeFields}
          readOnly={readOnly}
          serviceIdReadOnly={serviceIdReadOnly}
        />
        {!readOnly && (
          <FormActions>
            <FormCancelButton onClick={handleCancel} />
            <form.SubmitButton>{t('form.btn.save')}</form.SubmitButton>
          </FormActions>
        )}
      </form>
    </form.AppForm>
  );
};

type RouteDetailProps = Pick<Props, 'id' | 'serviceIdReadOnly'> & {
  back: BackTarget;
  onDeleteSuccess: () => void;
};
export const RouteDetail = (props: RouteDetailProps) => {
  const { id, back, onDeleteSuccess, serviceIdReadOnly } = props;
  const { t } = useTranslation();
  const [readOnly, setReadOnly] = useBoolean(true);
  const [testOpened, setTestOpened] = useBoolean(false);

  const { data: detail } = useQuery(getRouteQueryOptions(id));
  return (
    <ResourcePage
      resource="routes"
      id={id}
      back={back}
      record={detail?.value}
      readOnly={readOnly}
      onEdit={() => setReadOnly(false)}
      deleteApi={`${API_ROUTES}/${id}`}
      onDeleted={onDeleteSuccess}
      extra={
        <Button onClick={() => setTestOpened(true)} variant="outline">
          {t('test.entry')}
        </Button>
      }
    >
      <RouteTestDrawer
        opened={testOpened}
        onClose={() => setTestOpened(false)}
        id={id}
      />
      <Suspense
        fallback={
          <FormTOCBox>
            <Skeleton className="h-[400px]" />
          </FormTOCBox>
        }
      >
        <FormTOCBox>
          <RouteDetailForm
            readOnly={readOnly}
            setReadOnly={setReadOnly}
            id={id}
            serviceIdReadOnly={serviceIdReadOnly}
          />
        </FormTOCBox>
      </Suspense>
    </ResourcePage>
  );
};

function RouteComponent() {
  const { id } = useParams({ from: '/routes/detail/$id' });
  const navigate = useNavigate();
  return (
    <ContentCard>
      <RouteDetail
        back={{ to: '/routes' }}
        id={id}
        onDeleteSuccess={() => navigate({ to: '/routes' })}
      />
    </ContentCard>
  );
}

export const Route = createFileRoute('/routes/detail/$id')({
  component: RouteComponent,
  errorComponent: genDetailErrorComponent({
    idParam: 'id',
    resource: 'routes',
    to: '/routes',
  }),
});
