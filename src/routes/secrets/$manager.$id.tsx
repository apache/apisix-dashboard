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
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { getSecretQueryOptions } from '@/apis/hooks';
import { putSecretReq } from '@/apis/secrets';
import { useAppForm } from '@/components/form';
import { FormActions, FormCancelBtn } from '@/components/form/FormActions';
import { SaveError } from '@/components/form/SaveError';
import { FormPartSecret } from '@/components/form-slice/FormPartSecret';
import { type SecretFormValues } from '@/components/form-slice/secret-form';
import { genDrawerErrorComponent } from '@/components/page/genDrawerErrorComponent';
import { EditDrawer } from '@/components/page/ResourceDrawer';
import { type HeaderRecord } from '@/components/page/ResourceHeader';
import { API_SECRETS } from '@/config/constant';
import { req } from '@/config/req';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { APISIX, type APISIXType } from '@/types/schema/apisix';
import { pipeProduce } from '@/utils/producer';

const SecretDetailForm = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const close = () => navigate({ to: '/secrets', search: true });
  const { manager, id } = useParams({ from: '/secrets/$manager/$id' });

  const { data: secretData, refetch } = useSuspenseQuery(
    getSecretQueryOptions({
      id,
      manager: manager as APISIXType['Secret']['manager'],
    })
  );

  const form = useAppForm({
    defaultValues: secretData.value as SecretFormValues,
    validators: { onChange: APISIX.Secret },
    onSubmit: async ({ value }) => {
      await putSecret.mutateAsync(APISIX.Secret.parse(value));
    },
  });

  // Saved data becomes the reference the unsaved changes guard compares to.
  useEffect(() => {
    form.reset(secretData.value as SecretFormValues);
  }, [secretData, form]);

  const putSecret = useMutation({
    mutationFn: (d: APISIXType['Secret']) =>
      putSecretReq(req, pipeProduce()(d)),
    async onSuccess() {
      toast.success(t('info.edit.success', { name: t('secrets.singular') }));
      bypass();
      await queryClient.invalidateQueries({ queryKey: ['secrets'] });
      await refetch();
      await close();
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
        <SaveError error={putSecret.error} />
        <FormPartSecret form={form} readOnlyManager />
        <FormActions>
          <FormCancelBtn to="/secrets" />
          <form.SubmitButton>{t('form.btn.save')}</form.SubmitButton>
        </FormActions>
      </form>
    </form.AppForm>
  );
};

function RouteComponent() {
  const { manager, id } = useParams({ from: '/secrets/$manager/$id' });
  const { data } = useQuery(
    getSecretQueryOptions({
      id,
      manager: manager as APISIXType['Secret']['manager'],
    })
  );
  return (
    <EditDrawer
      resource="secrets"
      id={id}
      name={`${manager}/${id}`}
      record={data?.value as HeaderRecord | undefined}
      list={{ to: '/secrets' }}
      deleteApi={`${API_SECRETS}/${manager}/${id}`}
    >
      <SecretDetailForm key={`${manager}/${id}`} />
    </EditDrawer>
  );
}

export const Route = createFileRoute('/secrets/$manager/$id')({
  component: RouteComponent,
  errorComponent: genDrawerErrorComponent({
    idParam: 'id',
    resource: 'secrets',
    to: '/secrets',
  }),
});
