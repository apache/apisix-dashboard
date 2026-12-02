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

import { getSecretQueryOptions } from '@/apis/hooks';
import { putSecretReq } from '@/apis/secrets';
import { useAppForm } from '@/components/form';
import { FormActions, FormCancelButton } from '@/components/form/FormActions';
import { FormDisabledScope } from '@/components/form/FormDisabledScope';
import { FormPartSecret } from '@/components/form-slice/FormPartSecret';
import { FormTOCBox } from '@/components/form-slice/FormSection';
import type { SecretFormValues } from '@/components/form-slice/secret-form';
import { ContentCard } from '@/components/page/ContentCard';
import { genDetailErrorComponent } from '@/components/page/DetailNotFound';
import type { HeaderRecord } from '@/components/page/ResourceHeader';
import { ResourcePage } from '@/components/page/ResourcePage';
import { API_SECRETS } from '@/config/constant';
import { req } from '@/config/req';
import { useEditCancelGuard } from '@/hooks/useEditCancelGuard';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { APISIX, type APISIXType } from '@/types/schema/apisix';
import { pipeProduce } from '@/utils/producer';

type Props = {
  readOnly: boolean;
  setReadOnly: (v: boolean) => void;
};

const SecretDetailForm = (props: Props) => {
  const { readOnly, setReadOnly } = props;
  const { t } = useTranslation();
  const { manager, id } = useParams({ from: '/secrets/detail/$manager/$id' });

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
      await refetch();
      setReadOnly(true);
    },
  });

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
        <FormDisabledScope disabled={readOnly}>
          <FormPartSecret form={form} readOnlyManager />
        </FormDisabledScope>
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

function RouteComponent() {
  const [readOnly, setReadOnly] = useBoolean(true);
  const { manager, id } = useParams({ from: '/secrets/detail/$manager/$id' });
  const navigate = useNavigate();

  const { data: detail } = useQuery(
    getSecretQueryOptions({
      id,
      manager: manager as APISIXType['Secret']['manager'],
    })
  );
  return (
    <ContentCard>
      <ResourcePage
        resource="secrets"
        id={id}
        back={{ to: '/secrets' }}
        record={detail?.value as HeaderRecord | undefined}
        name={`${manager}/${id}`}
        readOnly={readOnly}
        onEdit={() => setReadOnly(false)}
        deleteApi={`${API_SECRETS}/${manager}/${id}`}
        onDeleted={() => navigate({ to: '/secrets' })}
      >
        <FormTOCBox>
          <SecretDetailForm readOnly={readOnly} setReadOnly={setReadOnly} />
        </FormTOCBox>
      </ResourcePage>
    </ContentCard>
  );
}

export const Route = createFileRoute('/secrets/detail/$manager/$id')({
  component: RouteComponent,
  errorComponent: genDetailErrorComponent({
    idParam: 'id',
    resource: 'secrets',
    to: '/secrets',
  }),
});
