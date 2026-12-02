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
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import type { z } from 'zod';

import { postRouteReq } from '@/apis/routes';
import { useAppForm } from '@/components/form';
import {
  FormActions,
  FormCancelBtn,
  type FormCancelBtnProps,
} from '@/components/form/FormActions';
import { FormPartRoute } from '@/components/form-slice/FormPartRoute';
import { routeFields } from '@/components/form-slice/FormPartRoute/fields';
import {
  RoutePostSchema,
  type RoutePostType,
} from '@/components/form-slice/FormPartRoute/schema';
import { produceRoute } from '@/components/form-slice/FormPartRoute/util';
import type { UpstreamFormValues } from '@/components/form-slice/FormPartUpstream/schema';
import {
  produceRmDisabledChecksOfNested,
  produceRmEmptyUpstreamFields,
  withUpstreamDefaults,
} from '@/components/form-slice/FormPartUpstream/util';
import { FormTOCBox } from '@/components/form-slice/FormSection';
import { ContentCard } from '@/components/page/ContentCard';
import { StepHeader } from '@/components/page/ResourcePage';
import { req } from '@/config/req';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import type { APISIXType } from '@/types/schema/apisix';
import { pipeProduce } from '@/utils/producer';

export type RouteFormValues = Omit<
  z.input<typeof RoutePostSchema>,
  'upstream'
> & { upstream?: UpstreamFormValues };

type Props = {
  navigate: (res: APISIXType['RespRouteDetail']) => Promise<void>;
  defaultValues?: Partial<RoutePostType>;
  cancelLink: FormCancelBtnProps;
  /** Keeps the service id as it is given in `defaultValues`. */
  serviceIdReadOnly?: boolean;
};

export const RouteAddForm = (props: Props) => {
  const { navigate, defaultValues, cancelLink, serviceIdReadOnly } = props;
  const { t } = useTranslation();

  const postRoute = useMutation({
    mutationFn: (d: RoutePostType) =>
      postRouteReq(
        req,
        pipeProduce(
          produceRmEmptyUpstreamFields,
          produceRoute
        )(d) as APISIXType['Route']
      ),
    async onSuccess(res) {
      toast.success(t('info.add.success', { name: t('routes.singular') }));
      bypass();
      await navigate(res);
    },
  });

  const form = useAppForm({
    defaultValues: {
      status: 1,
      priority: 0,
      upstream: withUpstreamDefaults({
        __checksEnabled: false,
        __checksPassiveEnabled: false,
      }),
      ...defaultValues,
    } as RouteFormValues,
    validators: { onChange: RoutePostSchema },
    onSubmit: async ({ value }) => {
      await postRoute.mutateAsync(
        RoutePostSchema.parse(produceRmDisabledChecksOfNested(value))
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
        <FormPartRoute
          form={form}
          fields={routeFields}
          serviceIdReadOnly={serviceIdReadOnly}
        />
        <FormActions>
          <FormCancelBtn {...cancelLink} />
          <form.SubmitButton>{t('form.btn.add')}</form.SubmitButton>
        </FormActions>
      </form>
    </form.AppForm>
  );
};

function RouteComponent() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <ContentCard>
      <StepHeader
        resource="routes"
        back={{ to: '/routes' }}
        title={t('info.add.title', { name: t('routes.singular') })}
      />
      <FormTOCBox>
        <RouteAddForm
          navigate={(res) =>
            navigate({
              to: '/routes/detail/$id',
              params: { id: res.data.value.id },
            })
          }
          cancelLink={{ to: '/routes' }}
        />
      </FormTOCBox>
    </ContentCard>
  );
}

export const Route = createFileRoute('/routes/add')({
  component: RouteComponent,
});
