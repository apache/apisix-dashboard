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
import { useTranslation } from 'react-i18next';

import type { NeedPluginSchema } from '@/apis/plugins';
import { withFieldGroup } from '@/components/form';
import { FormDisabledScope } from '@/components/form/FormDisabledScope';

import { FormOrDivider } from './FormOrDivider';
import { FormSection } from './FormSection';

type PluginsValues = {
  plugin_config_id?: string | number;
  plugins?: Record<string, object>;
};

/**
 * The plugins of a resource as a section of its own. Bind it with
 * `fields={{ plugins: 'plugins' }}`, with `plugin_config_id` as well when
 * `configId` is set.
 */
export const FormSectionPlugins = withFieldGroup({
  defaultValues: {} as PluginsValues,
  props: {} as {
    readOnly?: boolean;
    /** Shows the id of a plugin config above the plugins. */
    configId?: boolean;
    /** The plugin schema to edit against, `schema` unless told otherwise. */
    schema?: NeedPluginSchema['schema'];
  },
  render: function FormSectionPluginsRender({
    group,
    readOnly = false,
    configId = false,
    schema,
  }) {
    const { t } = useTranslation();
    return (
      <FormSection legend={t('form.plugins.label')}>
        {configId && (
          <>
            <FormDisabledScope disabled={readOnly}>
              <group.AppField name="plugin_config_id">
                {(field) => (
                  <field.ResourceRefField
                    resource="pluginConfigs"
                    label={t('form.plugins.configId')}
                  />
                )}
              </group.AppField>
            </FormDisabledScope>
            <FormOrDivider />
          </>
        )}
        <group.AppField name="plugins">
          {(field) => (
            <field.PluginsField label={null} readOnly={readOnly} schema={schema} />
          )}
        </group.AppField>
      </FormSection>
    );
  },
});
