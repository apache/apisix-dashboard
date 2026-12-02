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

import { getProtoQueryOptions } from '@/apis/hooks';
import { putProtoReq } from '@/apis/protos';
import { useAppForm } from '@/components/form';
import { FormActions, FormCancelButton } from '@/components/form/FormActions';
import { FormDisabledScope } from '@/components/form/FormDisabledScope';
import { FormPartProto } from '@/components/form-slice/FormPartProto';
import { FormTOCBox } from '@/components/form-slice/FormSection';
import { ContentCard } from '@/components/page/ContentCard';
import { genDetailErrorComponent } from '@/components/page/DetailNotFound';
import { ResourcePage } from '@/components/page/ResourcePage';
import { API_PROTOS } from '@/config/constant';
import { req } from '@/config/req';
import { useEditCancelGuard } from '@/hooks/useEditCancelGuard';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { APISIX, type APISIXType } from '@/types/schema/apisix';
import { pipeProduce } from '@/utils/producer';

type ProtoFormValues = z.input<typeof APISIX.Proto>;

type ProtoFormProps = {
  id: string;
  readOnly: boolean;
  setReadOnly: (v: boolean) => void;
};

const ProtoDetailForm = ({ id, readOnly, setReadOnly }: ProtoFormProps) => {
  const { t } = useTranslation();
  const { data: protoData, refetch } = useSuspenseQuery(
    getProtoQueryOptions(id)
  );

  const form = useAppForm({
    defaultValues: protoData.value as ProtoFormValues,
    validators: { onChange: APISIX.Proto },
    onSubmit: async ({ value }) => {
      await putProto.mutateAsync(APISIX.Proto.parse(value));
    },
  });

  const putProto = useMutation({
    mutationFn: (d: APISIXType['Proto']) => putProtoReq(req, pipeProduce()(d)),
    async onSuccess() {
      toast.success(t('info.edit.success', { name: t('protos.singular') }));
      await refetch();
      setReadOnly(true);
    },
  });

  // Saved data becomes the reference the unsaved changes guard compares to.
  useEffect(() => {
    form.reset(protoData.value as ProtoFormValues);
  }, [protoData, form]);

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
          <FormPartProto
            form={form}
            fields={{ content: 'content' }}
            allowUpload={!readOnly}
          />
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
  const { id } = useParams({ from: '/protos/detail/$id' });
  const [readOnly, setReadOnly] = useBoolean(true);
  const navigate = useNavigate();

  const { data: detail } = useQuery(getProtoQueryOptions(id));
  return (
    <ContentCard>
      <ResourcePage
        resource="protos"
        id={id}
        back={{ to: '/protos' }}
        record={detail?.value}
        readOnly={readOnly}
        onEdit={() => setReadOnly(false)}
        deleteApi={`${API_PROTOS}/${id}`}
        onDeleted={() => navigate({ to: '/protos' })}
      >
        <FormTOCBox>
          <ProtoDetailForm
            id={id}
            readOnly={readOnly}
            setReadOnly={setReadOnly}
          />
        </FormTOCBox>
      </ResourcePage>
    </ContentCard>
  );
}

export const Route = createFileRoute('/protos/detail/$id')({
  component: RouteComponent,
  errorComponent: genDetailErrorComponent({
    idParam: 'id',
    resource: 'protos',
    to: '/protos',
  }),
});
