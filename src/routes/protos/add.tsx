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
import {
  createFileRoute,
  useRouter as useReactRouter,
} from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { postProtoReq } from '@/apis/protos';
import { useAppForm } from '@/components/form';
import { FormActions, FormCancelBtn } from '@/components/form/FormActions';
import { FormPartProto } from '@/components/form-slice/FormPartProto';
import { ContentCard } from '@/components/page/ContentCard';
import { StepHeader } from '@/components/page/ResourcePage';
import { req } from '@/config/req';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import type { APISIXType } from '@/types/schema/apisix';
import { APISIXProtos } from '@/types/schema/apisix/protos';

const defaultValues: APISIXType['ProtoPost'] = {
  content: '',
};

const ProtoAddForm = () => {
  const { t } = useTranslation();
  const router = useReactRouter();

  const form = useAppForm({
    defaultValues,
    validators: { onChange: APISIXProtos.ProtoPost },
    onSubmit: async ({ value }) => {
      await postProto.mutateAsync(APISIXProtos.ProtoPost.parse(value));
    },
  });
  const { bypass } = useUnsavedChangesGuard(form);

  const postProto = useMutation({
    mutationFn: (d: APISIXType['ProtoPost']) => postProtoReq(req, d),
    async onSuccess() {
      toast.success(t('info.add.success', { name: t('protos.singular') }));
      bypass();
      await router.navigate({ to: '/protos' });
    },
  });

  return (
    <form.AppForm>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void form.handleSubmit();
        }}
      >
        <FormPartProto form={form} fields={{ content: 'content' }} />
        <FormActions>
          <form.SubmitButton>{t('form.btn.add')}</form.SubmitButton>
          <FormCancelBtn to="/protos" />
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
        resource="protos"
        back={{ to: '/protos' }}
        title={t('info.add.title', { name: t('protos.singular') })}
      />
      <ProtoAddForm />
    </ContentCard>
  );
}

export const Route = createFileRoute('/protos/add')({
  component: RouteComponent,
});
