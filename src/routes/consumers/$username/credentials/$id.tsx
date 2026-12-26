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
import { type z } from 'zod';

import { putCredentialReq } from '@/apis/credentials';
import { getCredentialQueryOptions } from '@/apis/hooks';
import { useAppForm } from '@/components/form';
import { FormActions, FormCancelBtn } from '@/components/form/FormActions';
import { SaveError } from '@/components/form/SaveError';
import { FormPartCredential } from '@/components/form-slice/FormPartCredential';
import { genDrawerErrorComponent } from '@/components/page/genDrawerErrorComponent';
import { EditDrawer } from '@/components/page/ResourceDrawer';
import { API_CREDENTIALS } from '@/config/constant';
import { req } from '@/config/req';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { APISIX, type APISIXType } from '@/types/schema/apisix';
import { pipeProduce } from '@/utils/producer';
import { resourceParams } from '@/utils/resource-params';

// The loaded value carries the timestamps, which the submit schema drops.
type CredentialFormValues = z.input<typeof APISIX.Credential>;

const CredentialDetailForm = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { username, id } = useParams({
    from: '/consumers/$username/credentials/$id',
  });

  const close = () =>
    navigate({
      to: '/consumers/$username/credentials',
      params: { username },
      search: true,
    });

  const { data: credentialData, refetch } = useSuspenseQuery(
    getCredentialQueryOptions(username, id)
  );

  const putCredential = useMutation({
    mutationFn: (d: APISIXType['CredentialPut']) =>
      putCredentialReq(req, pipeProduce()({ ...d, username })),
    async onSuccess() {
      toast.success(
        t('info.edit.success', { name: t('credentials.singular') })
      );
      bypass();
      await queryClient.invalidateQueries({ queryKey: ['credentials'] });
      await refetch();
      await close();
    },
  });

  const form = useAppForm({
    defaultValues: credentialData.value as CredentialFormValues,
    validators: { onChange: APISIX.Credential },
    onSubmit: async ({ value }) => {
      await putCredential.mutateAsync(APISIX.CredentialPut.parse(value));
    },
  });

  // Saved data becomes the reference the unsaved changes guard compares to.
  useEffect(() => {
    form.reset(credentialData.value as CredentialFormValues);
  }, [credentialData, form]);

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
        <SaveError error={putCredential.error} />
        <FormPartCredential
          form={form}
          fields={{ desc: 'desc', labels: 'labels', plugins: 'plugins' }}
        />
        <FormActions>
          <FormCancelBtn
            to="/consumers/$username/credentials"
            params={{ username }}
          />
          <form.SubmitButton>{t('form.btn.save')}</form.SubmitButton>
        </FormActions>
      </form>
    </form.AppForm>
  );
};

function RouteComponent() {
  const { username, id } = useParams({
    from: '/consumers/$username/credentials/$id',
  });
  const { data } = useQuery(getCredentialQueryOptions(username, id));
  return (
    <EditDrawer
      resource="credentials"
      id={id}
      record={data?.value}
      list={{ to: '/consumers/$username/credentials', params: { username } }}
      deleteApi={`${API_CREDENTIALS(username)}/${id}`}
    >
      <CredentialDetailForm key={id} />
    </EditDrawer>
  );
}

export const Route = createFileRoute('/consumers/$username/credentials/$id')({
  params: resourceParams('id'),
  component: RouteComponent,
  errorComponent: genDrawerErrorComponent({
    idParam: 'id',
    resource: 'credentials',
    to: '/consumers/$username/credentials',
  }),
});
