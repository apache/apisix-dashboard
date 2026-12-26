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

import { putConsumerGroupReq } from '@/apis/consumer_groups';
import { getConsumerGroupQueryOptions } from '@/apis/hooks';
import { useAppForm } from '@/components/form';
import { FormActions, FormCancelBtn } from '@/components/form/FormActions';
import { SaveError } from '@/components/form/SaveError';
import { FormPartBasic } from '@/components/form-slice/FormPartBasic';
import { FormSectionPlugins } from '@/components/form-slice/FormSectionPlugins';
import { genDrawerErrorComponent } from '@/components/page/genDrawerErrorComponent';
import { EditDrawer } from '@/components/page/ResourceDrawer';
import { API_CONSUMER_GROUPS } from '@/config/constant';
import { req } from '@/config/req';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { APISIX, type APISIXType } from '@/types/schema/apisix';
import { pipeProduce } from '@/utils/producer';
import { resourceParams } from '@/utils/resource-params';

// The loaded value carries the timestamps, which the submit schema drops.
type ConsumerGroupFormValues = z.input<typeof APISIX.ConsumerGroup>;

const ConsumerGroupDetailForm = ({ id }: { id: string }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const close = () => navigate({ to: '/consumer_groups', search: true });

  const consumerGroupQuery = useSuspenseQuery(getConsumerGroupQueryOptions(id));
  const { data } = consumerGroupQuery;

  const putConsumerGroup = useMutation({
    mutationFn: (d: APISIXType['ConsumerGroupPut']) =>
      putConsumerGroupReq(req, d),
    async onSuccess() {
      toast.success(
        t('info.edit.success', { name: t('consumerGroups.singular') })
      );
      bypass();
      await queryClient.invalidateQueries({ queryKey: ['consumer_groups'] });
      await consumerGroupQuery.refetch();
      await close();
    },
  });

  const form = useAppForm({
    defaultValues: data.value as ConsumerGroupFormValues,
    validators: { onChange: APISIX.ConsumerGroup },
    onSubmit: async ({ value }) => {
      await putConsumerGroup.mutateAsync(
        pipeProduce()({ ...APISIX.ConsumerGroupPut.parse(value), id })
      );
    },
  });

  // Saved data becomes the reference the unsaved changes guard compares to.
  useEffect(() => {
    form.reset(data.value as ConsumerGroupFormValues);
  }, [form, data.value]);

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
        <SaveError error={putConsumerGroup.error} />
        <FormPartBasic
          form={form}
          fields={{ desc: 'desc', labels: 'labels' }}
          showName={false}
        />
        <FormSectionPlugins form={form} fields={{ plugins: 'plugins' }} />
        <FormActions>
          <FormCancelBtn to="/consumer_groups" />
          <form.SubmitButton>{t('form.btn.save')}</form.SubmitButton>
        </FormActions>
      </form>
    </form.AppForm>
  );
};

function RouteComponent() {
  const { id } = useParams({ from: '/consumer_groups/$id' });
  const { data } = useQuery(getConsumerGroupQueryOptions(id));
  return (
    <EditDrawer
      resource="consumerGroups"
      id={id}
      record={data?.value}
      list={{ to: '/consumer_groups' }}
      deleteApi={`${API_CONSUMER_GROUPS}/${id}`}
    >
      <ConsumerGroupDetailForm key={id} id={id} />
    </EditDrawer>
  );
}

export const Route = createFileRoute('/consumer_groups/$id')({
  params: resourceParams('id'),
  component: RouteComponent,
  errorComponent: genDrawerErrorComponent({
    idParam: 'id',
    resource: 'consumerGroups',
    to: '/consumer_groups',
  }),
});
