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
import { createFileRoute, useRouter } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';

import { postUpstreamReq } from '@/apis/upstreams';
import { useAppForm } from '@/components/form';
import { FormActions, FormCancelBtn } from '@/components/form/FormActions';
import { FormPartUpstream } from '@/components/form-slice/FormPartUpstream';
import {
  FormPartUpstreamSchema,
  type UpstreamFormValues,
} from '@/components/form-slice/FormPartUpstream/schema';
import {
  produceRmDisabledChecks,
  produceRmEmptyUpstreamFields,
  withUpstreamDefaults,
} from '@/components/form-slice/FormPartUpstream/util';
import { FormTOCBox } from '@/components/form-slice/FormSection';
import { ContentCard } from '@/components/page/ContentCard';
import { StepHeader } from '@/components/page/ResourcePage';
import { req } from '@/config/req';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { pipeProduce } from '@/utils/producer';

const PostUpstreamSchema = FormPartUpstreamSchema.omit({
  id: true,
});

type PostUpstreamType = z.infer<typeof PostUpstreamSchema>;

// The upstream sits under a key, which is the shape that the inline upstream
// of a route has as well.
const FormSchema = z.object({ upstream: PostUpstreamSchema });

const UpstreamAddForm = () => {
  const { t } = useTranslation();
  const router = useRouter();

  const postUpstream = useMutation({
    mutationFn: (d: PostUpstreamType) => postUpstreamReq(req, d),
    async onSuccess(data) {
      toast.success(t('info.add.success', { name: t('upstreams.singular') }));
      bypass();
      await router.navigate({
        to: '/upstreams/detail/$id',
        params: { id: data.data.value.id },
      });
    },
  });

  const form = useAppForm({
    defaultValues: {
      upstream: withUpstreamDefaults({
        __checksEnabled: false,
        __checksPassiveEnabled: false,
      }),
    } as { upstream: UpstreamFormValues },
    validators: { onChange: FormSchema },
    onSubmit: async ({ value }) => {
      const upstream = produceRmDisabledChecks(
        PostUpstreamSchema.parse(value.upstream)
      );
      await postUpstream.mutateAsync(
        pipeProduce(produceRmEmptyUpstreamFields)(upstream)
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
        <FormPartUpstream form={form} fields="upstream" />
        <FormActions>
          <form.SubmitButton>{t('form.btn.add')}</form.SubmitButton>
          <FormCancelBtn to="/upstreams" />
        </FormActions>
      </form>
    </form.AppForm>
  );
};

function RouteComponent() {
  const { t } = useTranslation();
  return (
    <ContentCard>
      <StepHeader
        resource="upstreams"
        back={{ to: '/upstreams' }}
        title={t('info.add.title', { name: t('upstreams.singular') })}
      />
      <FormTOCBox>
        <UpstreamAddForm />
      </FormTOCBox>
    </ContentCard>
  );
}

export const Route = createFileRoute('/upstreams/add')({
  component: RouteComponent,
});
