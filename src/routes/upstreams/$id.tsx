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
import {
  useMutation,
  useQuery,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query';
import {
  createFileRoute,
  useNavigate,
  useParams,
} from '@tanstack/react-router';
import { Suspense, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';

import { getUpstreamQueryOptions } from '@/apis/hooks';
import { putUpstreamReq } from '@/apis/upstreams';
import { useAppForm } from '@/components/form';
import { FormActions, FormCancelBtn } from '@/components/form/FormActions';
import { SaveError } from '@/components/form/SaveError';
import { FormPartUpstream } from '@/components/form-slice/FormPartUpstream';
import {
  FormPartUpstreamSchema,
  type UpstreamFormValues,
} from '@/components/form-slice/FormPartUpstream/schema';
import {
  produceRmDisabledChecks,
  produceRmEmptyUpstreamFields,
  produceToUpstreamForm,
} from '@/components/form-slice/FormPartUpstream/util';
import { FormDrawer } from '@/components/page/FormDrawer';
import { genDrawerErrorComponent } from '@/components/page/genDrawerErrorComponent';
import {
  ResourceActions,
  ResourceMeta,
} from '@/components/page/ResourceHeader';
import { API_UPSTREAMS } from '@/config/constant';
import { req } from '@/config/req';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import type { APISIXType } from '@/types/schema/apisix';
import { pipeProduce } from '@/utils/producer';
import { resourceParams } from '@/utils/resource-params';

const FormSchema = z.object({ upstream: FormPartUpstreamSchema });
type FormValues = { upstream: UpstreamFormValues };

const toFormValues = (upstream: APISIXType['Upstream']): FormValues => ({
  upstream: produceToUpstreamForm(upstream) as UpstreamFormValues,
});

const UpstreamEditForm = ({ id }: { id: string }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const close = () => navigate({ to: '/upstreams', search: true });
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
      bypass();
      await queryClient.invalidateQueries({ queryKey: ['upstreams'] });
      await refetch();
      await close();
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
        <SaveError error={putUpstream.error} />
        <FormPartUpstream form={form} fields="upstream" />
        <FormActions>
          <FormCancelBtn to="/upstreams" />
          <form.SubmitButton>{t('form.btn.save')}</form.SubmitButton>
        </FormActions>
      </form>
    </form.AppForm>
  );
};

function RouteComponent() {
  const { id } = useParams({ from: '/upstreams/$id' });
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data } = useQuery(getUpstreamQueryOptions(id));
  return (
    <FormDrawer
      title={t('info.edit.title', { name: t('upstreams.singular') })}
      description={data?.value.name || id}
      onClose={() => void navigate({ to: '/upstreams', search: true })}
      meta={<ResourceMeta id={id} record={data?.value} />}
      actions={
        data && (
          <ResourceActions
            resource="upstreams"
            id={id}
            deleteApi={`${API_UPSTREAMS}/${id}`}
            onDeleted={() =>
              navigate({
                to: '/upstreams',
                search: true,
                ignoreBlocker: true,
              })
            }
          />
        )
      }
    >
      <Suspense fallback={<Skeleton className="mt-4 h-[400px]" />}>
        <UpstreamEditForm key={id} id={id} />
      </Suspense>
    </FormDrawer>
  );
}

export const Route = createFileRoute('/upstreams/$id')({
  params: resourceParams('id'),
  component: RouteComponent,
  errorComponent: genDrawerErrorComponent({
    idParam: 'id',
    resource: 'upstreams',
    to: '/upstreams',
  }),
});
