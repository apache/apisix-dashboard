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
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { nanoid } from 'nanoid';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type z } from 'zod';

import { putPluginConfigReq } from '@/apis/plugin_configs';
import { useAppForm } from '@/components/form';
import { FormActions, FormCancelBtn } from '@/components/form/FormActions';
import { SaveError } from '@/components/form/SaveError';
import { FormPartBasic } from '@/components/form-slice/FormPartBasic';
import { FormSectionGeneral } from '@/components/form-slice/FormSectionGeneral';
import { FormSectionPlugins } from '@/components/form-slice/FormSectionPlugins';
import { AddDrawer } from '@/components/page/ResourceDrawer';
import { req } from '@/config/req';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { APISIX, type APISIXType } from '@/types/schema/apisix';
import { pipeProduce } from '@/utils/producer';

type PluginConfigFormValues = z.input<typeof APISIX.PluginConfigPut>;

const PluginConfigAddForm = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [id] = useState(() => nanoid());

  const form = useAppForm({
    defaultValues: { id } as PluginConfigFormValues,
    validators: { onChange: APISIX.PluginConfigPut },
    onSubmit: async ({ value }) => {
      await putPluginConfig.mutateAsync(
        pipeProduce()(APISIX.PluginConfigPut.parse(value))
      );
    },
  });
  const { bypass } = useUnsavedChangesGuard(form);

  const putPluginConfig = useMutation({
    mutationFn: (d: APISIXType['PluginConfigPut']) =>
      putPluginConfigReq(req, d),
    async onSuccess() {
      toast.success(
        t('info.add.success', { name: t('pluginConfigs.singular') })
      );
      bypass();
      await queryClient.invalidateQueries({ queryKey: ['plugin_configs'] });
      await navigate({ to: '/plugin_configs', search: true });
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
        <SaveError error={putPluginConfig.error} />
        <FormSectionGeneral form={form} fields={{ id: 'id' }} />
        <FormPartBasic
          form={form}
          fields={{ name: 'name', desc: 'desc', labels: 'labels' }}
        />
        <FormSectionPlugins form={form} fields={{ plugins: 'plugins' }} />
        <FormActions>
          <FormCancelBtn to="/plugin_configs" />
          <form.SubmitButton>{t('form.btn.add')}</form.SubmitButton>
        </FormActions>
      </form>
    </form.AppForm>
  );
};

function RouteComponent() {
  return (
    <AddDrawer resource="pluginConfigs" list={{ to: '/plugin_configs' }}>
      <PluginConfigAddForm />
    </AddDrawer>
  );
}

export const Route = createFileRoute('/plugin_configs/add')({
  component: RouteComponent,
});
