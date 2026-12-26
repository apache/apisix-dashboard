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

import { getProtoQueryOptions } from '@/apis/hooks';
import { putProtoReq } from '@/apis/protos';
import { useAppForm } from '@/components/form';
import { FormActions, FormCancelBtn } from '@/components/form/FormActions';
import { SaveError } from '@/components/form/SaveError';
import { FormPartProto } from '@/components/form-slice/FormPartProto';
import { genDrawerErrorComponent } from '@/components/page/genDrawerErrorComponent';
import { EditDrawer } from '@/components/page/ResourceDrawer';
import { API_PROTOS } from '@/config/constant';
import { req } from '@/config/req';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { APISIX, type APISIXType } from '@/types/schema/apisix';
import { pipeProduce } from '@/utils/producer';
import { resourceParams } from '@/utils/resource-params';

type ProtoFormValues = z.input<typeof APISIX.Proto>;

const ProtoDetailForm = ({ id }: { id: string }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const close = () => navigate({ to: '/protos', search: true });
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
      bypass();
      await queryClient.invalidateQueries({ queryKey: ['protos'] });
      await refetch();
      await close();
    },
  });

  // Saved data becomes the reference the unsaved changes guard compares to.
  useEffect(() => {
    form.reset(protoData.value as ProtoFormValues);
  }, [protoData, form]);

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
        <SaveError error={putProto.error} />
        <FormPartProto form={form} fields={{ content: 'content' }} />
        <FormActions>
          <FormCancelBtn to="/protos" />
          <form.SubmitButton>{t('form.btn.save')}</form.SubmitButton>
        </FormActions>
      </form>
    </form.AppForm>
  );
};

function RouteComponent() {
  const { id } = useParams({ from: '/protos/$id' });
  const { data } = useQuery(getProtoQueryOptions(id));
  return (
    <EditDrawer
      resource="protos"
      id={id}
      record={data?.value}
      list={{ to: '/protos' }}
      deleteApi={`${API_PROTOS}/${id}`}
    >
      <ProtoDetailForm key={id} id={id} />
    </EditDrawer>
  );
}

export const Route = createFileRoute('/protos/$id')({
  params: resourceParams('id'),
  component: RouteComponent,
  errorComponent: genDrawerErrorComponent({
    idParam: 'id',
    resource: 'protos',
    to: '/protos',
  }),
});
