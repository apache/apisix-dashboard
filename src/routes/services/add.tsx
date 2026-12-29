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
import { Switch, toast } from '@api7/ui-components';
import { useMutation } from '@tanstack/react-query';
import { createFileRoute, useRouter } from '@tanstack/react-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { z } from 'zod';

import { postRouteReq } from '@/apis/routes';
import { postServiceReq, type ServicePostType } from '@/apis/services';
import { useAppForm } from '@/components/form';
import { FormActions, FormCancelBtn } from '@/components/form/FormActions';
import { SaveError } from '@/components/form/SaveError';
import { FormPartService } from '@/components/form-slice/FormPartService';
import { ServicePostSchema } from '@/components/form-slice/FormPartService/schema';
import type { UpstreamFormValues } from '@/components/form-slice/FormPartUpstream/schema';
import {
  produceRmDisabledChecksOfNested,
  produceRmEmptyUpstreamFields,
  withUpstreamDefaults,
} from '@/components/form-slice/FormPartUpstream/util';
import { FormSection } from '@/components/form-slice/FormSection';
import { FormPage } from '@/components/page/FormPage';
import {
  type FirstRoute,
  FirstRouteSchema,
  toRouteOfService,
} from '@/components/page-slice/services/first-route';
import { req } from '@/config/req';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import type { APISIXType } from '@/types/schema/apisix';
import { APISIX } from '@/types/schema/apisix';
import { produceRmUpstreamWhenHas } from '@/utils/form-producer';
import { pipeProduce } from '@/utils/producer';

type ServiceFormValues = Omit<z.input<typeof ServicePostSchema>, 'upstream'> & {
  upstream?: UpstreamFormValues;
};

const ServiceAddForm = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const [withRoute, setWithRoute] = useState(false);
  const routeForm = useAppForm({
    defaultValues: { name: '', uri: '', methods: [] } as FirstRoute,
    validators: { onChange: FirstRouteSchema },
  });

  const postService = useMutation({
    mutationFn: (d: ServicePostType) =>
      postServiceReq(
        req,
        pipeProduce(
          produceRmUpstreamWhenHas('upstream_id'),
          produceRmEmptyUpstreamFields
        )(d) as ServicePostType
      ),
    async onSuccess(res) {
      const { id } = res.data.value;
      toast.success(t('info.add.success', { name: t('services.singular') }));
      bypass();
      if (withRoute) {
        try {
          await postRouteReq(
            req,
            toRouteOfService(routeForm.state.values, id) as APISIXType['Route']
          );
        } catch {
          // The service stays. The interceptor says why the route was refused.
          toast.error(t('form.services.firstRouteFailed'));
        }
      }
      await router.navigate({ to: '/services/$id', params: { id } });
    },
  });

  const form = useAppForm({
    defaultValues: {
      upstream: withUpstreamDefaults({
        __checksEnabled: false,
        __checksPassiveEnabled: false,
      }),
    } as ServiceFormValues,
    validators: { onChange: ServicePostSchema },
    onSubmit: async ({ value }) => {
      if (withRoute) {
        await routeForm.handleSubmit();
        if (!routeForm.state.isValid) return;
      }
      await postService.mutateAsync(
        ServicePostSchema.parse(produceRmDisabledChecksOfNested(value))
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
        <SaveError error={postService.error} />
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
        />
        <FormSection
          legend={t('form.services.firstRoute')}
          description={t('form.services.firstRouteDesc')}
          extra={
            <Switch
              aria-label={t('form.services.firstRoute')}
              checked={withRoute}
              onCheckedChange={setWithRoute}
            />
          }
        >
          {withRoute && (
            <>
              <routeForm.AppField name="name">
                {(f) => <f.TextField label={t('form.basic.name')} />}
              </routeForm.AppField>
              <routeForm.AppField name="uri">
                {(f) => <f.TextField label={t('form.routes.uri')} />}
              </routeForm.AppField>
              <routeForm.AppField name="methods">
                {(f) => (
                  <f.ComboboxField
                    label={t('form.routes.methods')}
                    items={APISIX.HttpMethod.options.map((o) => o.value)}
                    multiple
                  />
                )}
              </routeForm.AppField>
            </>
          )}
        </FormSection>
        <FormActions>
          <FormCancelBtn to="/services" />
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
      resource="services"
      title={t('info.add.title', { name: t('services.singular') })}
      back={{ to: '/services' }}
    >
      <ServiceAddForm />
    </FormPage>
  );
}

export const Route = createFileRoute('/services/add')({
  component: RouteComponent,
});
