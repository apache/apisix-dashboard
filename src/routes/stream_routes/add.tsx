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

import { postStreamRouteReq } from '@/apis/stream_routes';
import { useAppForm } from '@/components/form';
import {
  FormActions,
  FormCancelBtn,
  type FormCancelBtnProps,
} from '@/components/form/FormActions';
import { FormPartStreamRoute } from '@/components/form-slice/FormPartStreamRoute';
import { streamRouteFields } from '@/components/form-slice/FormPartStreamRoute/fields';
import {
  StreamRoutePostSchema,
  type StreamRoutePostType,
} from '@/components/form-slice/FormPartStreamRoute/schema';
import { produceStreamRoute } from '@/components/form-slice/FormPartStreamRoute/util';
import type { UpstreamFormValues } from '@/components/form-slice/FormPartUpstream/schema';
import {
  produceRmDisabledChecksOfNested,
  withUpstreamDefaults,
} from '@/components/form-slice/FormPartUpstream/util';
import { FormTOCBox } from '@/components/form-slice/FormSection';
import { ContentCard } from '@/components/page/ContentCard';
import { StepHeader } from '@/components/page/ResourcePage';
import { StreamRoutesErrorComponent } from '@/components/page-slice/stream_routes/ErrorComponent';
import { req } from '@/config/req';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import type { APISIXType } from '@/types/schema/apisix';

export type StreamRouteFormValues = Omit<
  z.input<typeof StreamRoutePostSchema>,
  'upstream'
> & { upstream?: UpstreamFormValues };

type Props = {
  navigate: (res: APISIXType['RespStreamRouteDetail']) => Promise<void>;
  defaultValues?: Partial<StreamRoutePostType>;
  cancelLink: FormCancelBtnProps;
  /** Keeps the service id as it is given in `defaultValues`. */
  serviceIdReadOnly?: boolean;
};

export const StreamRouteAddForm = (props: Props) => {
  const { navigate, defaultValues, cancelLink, serviceIdReadOnly } = props;
  const { t } = useTranslation();

  const postStreamRoute = useMutation({
    mutationFn: (d: StreamRoutePostType) =>
      postStreamRouteReq(req, produceStreamRoute(d)),
    async onSuccess(res) {
      toast.success(
        t('info.add.success', { name: t('streamRoutes.singular') })
      );
      bypass();
      await navigate(res);
    },
  });

  const form = useAppForm({
    defaultValues: {
      upstream: withUpstreamDefaults({
        __checksEnabled: false,
        __checksPassiveEnabled: false,
      }),
      ...defaultValues,
    } as StreamRouteFormValues,
    validators: { onChange: StreamRoutePostSchema },
    onSubmit: async ({ value }) => {
      await postStreamRoute.mutateAsync(
        StreamRoutePostSchema.parse(produceRmDisabledChecksOfNested(value))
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
        <FormPartStreamRoute
          form={form}
          fields={streamRouteFields}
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
        resource="streamRoutes"
        back={{ to: '/stream_routes' }}
        title={t('info.add.title', { name: t('streamRoutes.singular') })}
      />
      <FormTOCBox>
        <StreamRouteAddForm
          navigate={(res) =>
            navigate({
              to: '/stream_routes/detail/$id',
              params: { id: res.data.value.id },
            })
          }
          cancelLink={{ to: '/stream_routes' }}
        />
      </FormTOCBox>
    </ContentCard>
  );
}

export const Route = createFileRoute('/stream_routes/add')({
  component: RouteComponent,
  errorComponent: StreamRoutesErrorComponent,
});
