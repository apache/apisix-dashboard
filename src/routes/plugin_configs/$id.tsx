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

import { getPluginConfigQueryOptions } from '@/apis/hooks';
import { putPluginConfigReq } from '@/apis/plugin_configs';
import { useAppForm } from '@/components/form';
import { FormActions, FormCancelBtn } from '@/components/form/FormActions';
import { SaveError } from '@/components/form/SaveError';
import { FormPartBasic } from '@/components/form-slice/FormPartBasic';
import { FormSectionPlugins } from '@/components/form-slice/FormSectionPlugins';
import { genDrawerErrorComponent } from '@/components/page/genDrawerErrorComponent';
import { EditDrawer } from '@/components/page/ResourceDrawer';
import { API_PLUGIN_CONFIGS } from '@/config/constant';
import { req } from '@/config/req';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { APISIX, type APISIXType } from '@/types/schema/apisix';
import { pipeProduce } from '@/utils/producer';
import { resourceParams } from '@/utils/resource-params';

// The loaded value carries the timestamps, which the submit schema drops.
type PluginConfigFormValues = z.input<typeof APISIX.PluginConfig>;

const PluginConfigDetailForm = ({ id }: { id: string }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const close = () => navigate({ to: '/plugin_configs', search: true });

  const pluginConfigQuery = useSuspenseQuery(getPluginConfigQueryOptions(id));
  const initialValue = pluginConfigQuery.data.value as PluginConfigFormValues;

  const putPluginConfig = useMutation({
    mutationFn: (d: APISIXType['PluginConfigPut']) =>
      putPluginConfigReq(req, pipeProduce()({ ...d, id })),
    async onSuccess() {
      toast.success(
        t('info.edit.success', { name: t('pluginConfigs.singular') })
      );
      bypass();
      await queryClient.invalidateQueries({ queryKey: ['plugin_configs'] });
      await pluginConfigQuery.refetch();
      await close();
    },
  });

  const form = useAppForm({
    defaultValues: initialValue,
    validators: { onChange: APISIX.PluginConfig },
    onSubmit: async ({ value }) => {
      await putPluginConfig.mutateAsync(APISIX.PluginConfigPut.parse(value));
    },
  });

  // Saved data becomes the reference the unsaved changes guard compares to.
  useEffect(() => {
    form.reset(initialValue);
  }, [form, initialValue]);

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
        <SaveError error={putPluginConfig.error} />
        <FormPartBasic
          form={form}
          fields={{ name: 'name', desc: 'desc', labels: 'labels' }}
        />
        <FormSectionPlugins form={form} fields={{ plugins: 'plugins' }} />
        <FormActions>
          <FormCancelBtn to="/plugin_configs" />
          <form.SubmitButton>{t('form.btn.save')}</form.SubmitButton>
        </FormActions>
      </form>
    </form.AppForm>
  );
};

function RouteComponent() {
  const { id } = useParams({ from: '/plugin_configs/$id' });
  const { data } = useQuery(getPluginConfigQueryOptions(id));
  return (
    <EditDrawer
      resource="pluginConfigs"
      id={id}
      record={data?.value}
      list={{ to: '/plugin_configs' }}
      deleteApi={`${API_PLUGIN_CONFIGS}/${id}`}
    >
      <PluginConfigDetailForm key={id} id={id} />
    </EditDrawer>
  );
}

export const Route = createFileRoute('/plugin_configs/$id')({
  params: resourceParams('id'),
  component: RouteComponent,
  errorComponent: genDrawerErrorComponent({
    idParam: 'id',
    resource: 'pluginConfigs',
    to: '/plugin_configs',
  }),
});
