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
import { useMutation, useQuery, useSuspenseQuery } from '@tanstack/react-query';
import {
  createFileRoute,
  useNavigate,
  useParams,
} from '@tanstack/react-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useBoolean } from 'react-use';
import type { z } from 'zod';

import { putCredentialReq } from '@/apis/credentials';
import { getCredentialQueryOptions } from '@/apis/hooks';
import { useAppForm } from '@/components/form';
import { FormActions, FormCancelButton } from '@/components/form/FormActions';
import { FormPartCredential } from '@/components/form-slice/FormPartCredential';
import { FormTOCBox } from '@/components/form-slice/FormSection';
import { genDetailErrorComponent } from '@/components/page/DetailNotFound';
import { ResourcePage } from '@/components/page/ResourcePage';
import { API_CREDENTIALS } from '@/config/constant';
import { req } from '@/config/req';
import { useEditCancelGuard } from '@/hooks/useEditCancelGuard';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { APISIX, type APISIXType } from '@/types/schema/apisix';
import { pipeProduce } from '@/utils/producer';

// The loaded value carries the timestamps, which the submit schema drops.
type CredentialFormValues = z.input<typeof APISIX.Credential>;

type CredentialFormProps = {
  readOnly: boolean;
  setReadOnly: (v: boolean) => void;
};

const CredentialDetailForm = (props: CredentialFormProps) => {
  const { readOnly, setReadOnly } = props;
  const { t } = useTranslation();
  const { username, id } = useParams({
    from: '/consumers/detail/$username/credentials/detail/$id',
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
      await refetch();
      setReadOnly(true);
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
        <FormPartCredential
          form={form}
          fields={{ desc: 'desc', labels: 'labels', plugins: 'plugins' }}
          readOnly={readOnly}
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

function RouteComponent() {
  const [readOnly, setReadOnly] = useBoolean(true);
  const { username, id } = useParams({
    from: '/consumers/detail/$username/credentials/detail/$id',
  });
  const navigate = useNavigate();

  const { data: detail } = useQuery(getCredentialQueryOptions(username, id));
  return (
    <ResourcePage
      resource="credentials"
      id={id}
      back={{
        to: '/consumers/detail/$username/credentials',
        params: { username },
      }}
      record={detail?.value}
      readOnly={readOnly}
      onEdit={() => setReadOnly(false)}
      deleteApi={`${API_CREDENTIALS(username)}/${id}`}
      onDeleted={() =>
        navigate({ to: `/consumers/detail/${username}/credentials` })
      }
    >
      <FormTOCBox>
        <CredentialDetailForm readOnly={readOnly} setReadOnly={setReadOnly} />
      </FormTOCBox>
    </ResourcePage>
  );
}

export const Route = createFileRoute(
  '/consumers/detail/$username/credentials/detail/$id'
)({
  component: RouteComponent,
  errorComponent: genDetailErrorComponent({
    idParam: 'id',
    resource: 'credentials',
    to: '/consumers/detail/$username/credentials',
  }),
});
