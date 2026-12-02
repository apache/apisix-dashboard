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

import { getPluginConfigQueryOptions } from '@/apis/hooks';
import { putPluginConfigReq } from '@/apis/plugin_configs';
import { useAppForm } from '@/components/form';
import { FormActions, FormCancelButton } from '@/components/form/FormActions';
import { FormDisabledScope } from '@/components/form/FormDisabledScope';
import { FormPartBasic } from '@/components/form-slice/FormPartBasic';
import { FormTOCBox } from '@/components/form-slice/FormSection';
import { FormSectionPlugins } from '@/components/form-slice/FormSectionPlugins';
import { ContentCard } from '@/components/page/ContentCard';
import { genDetailErrorComponent } from '@/components/page/DetailNotFound';
import { ResourcePage } from '@/components/page/ResourcePage';
import { API_PLUGIN_CONFIGS } from '@/config/constant';
import { req } from '@/config/req';
import { useEditCancelGuard } from '@/hooks/useEditCancelGuard';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { APISIX, type APISIXType } from '@/types/schema/apisix';
import { pipeProduce } from '@/utils/producer';

// The loaded value carries the timestamps, which the submit schema drops.
type PluginConfigFormValues = z.input<typeof APISIX.PluginConfig>;

type Props = {
  readOnly: boolean;
  setReadOnly: (v: boolean) => void;
};

const PluginConfigDetailForm = (props: Props) => {
  const { readOnly, setReadOnly } = props;
  const { id } = useParams({ from: '/plugin_configs/detail/$id' });
  const { t } = useTranslation();

  const pluginConfigQuery = useSuspenseQuery(getPluginConfigQueryOptions(id));
  const initialValue = pluginConfigQuery.data.value as PluginConfigFormValues;

  const putPluginConfig = useMutation({
    mutationFn: (d: APISIXType['PluginConfigPut']) =>
      putPluginConfigReq(req, pipeProduce()({ ...d, id })),
    async onSuccess() {
      toast.success(
        t('info.edit.success', { name: t('pluginConfigs.singular') })
      );
      await pluginConfigQuery.refetch();
      setReadOnly(true);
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
          <FormPartBasic
            form={form}
            fields={{ name: 'name', desc: 'desc', labels: 'labels' }}
          />
        </FormDisabledScope>
        {/* Not inside the disabled scope: a disabled fieldset would also
            disable the buttons that open a plugin for viewing. */}
        <FormSectionPlugins
          form={form}
          fields={{ plugins: 'plugins' }}
          readOnly={readOnly}
        />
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
  const { id } = useParams({ from: '/plugin_configs/detail/$id' });
  const [readOnly, setReadOnly] = useBoolean(true);
  const navigate = useNavigate();

  const { data: detail } = useQuery(getPluginConfigQueryOptions(id));
  return (
    <ContentCard>
      <ResourcePage
        resource="pluginConfigs"
        id={id}
        back={{ to: '/plugin_configs' }}
        record={detail?.value}
        readOnly={readOnly}
        onEdit={() => setReadOnly(false)}
        deleteApi={`${API_PLUGIN_CONFIGS}/${id}`}
        onDeleted={() => navigate({ to: '/plugin_configs' })}
      >
        <FormTOCBox>
          <PluginConfigDetailForm
            readOnly={readOnly}
            setReadOnly={setReadOnly}
          />
        </FormTOCBox>
      </ResourcePage>
    </ContentCard>
  );
}

export const Route = createFileRoute('/plugin_configs/detail/$id')({
  component: RouteComponent,
  errorComponent: genDetailErrorComponent({
    idParam: 'id',
    resource: 'pluginConfigs',
    to: '/plugin_configs',
  }),
});
