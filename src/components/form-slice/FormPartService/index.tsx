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

import { withFieldGroup } from '@/components/form';
import { useOptional } from '@/components/form/form-cards';
import { FormDisabledScope } from '@/components/form/FormDisabledScope';

import { AdvancedSection } from '../AdvancedSection';
import { FormPartBasic } from '../FormPartBasic';
import type { UpstreamFormValues } from '../FormPartUpstream/schema';
import { FormSection } from '../FormSection';
import { FormSectionPlugins } from '../FormSectionPlugins';
import { FormSectionUpstream } from '../FormSectionUpstream';

type ServiceValues = {
  name?: string;
  desc?: string;
  labels?: Record<string, string>;
  enable_websocket?: boolean;
  script?: string;
  hosts?: string[];
  upstream_id?: string | number;
  upstream?: UpstreamFormValues;
  plugins?: Record<string, object>;
};

export type ServiceSection = 'basic' | 'upstream' | 'plugins';

const ALL_SECTIONS: readonly ServiceSection[] = [
  'basic',
  'upstream',
  'plugins',
];

/** The fields of a service. */
export const FormPartService = withFieldGroup({
  defaultValues: {} as ServiceValues,
  props: {} as {
    readOnly?: boolean;
    /** The sections to show. The others keep their values in the form. */
    sections?: readonly ServiceSection[];
  },
  render: function FormPartServiceRender({
    group,
    readOnly = false,
    sections = ALL_SECTIONS,
  }) {
    const { t } = useTranslation();
    const optional = useOptional();
    return (
      <>
        <FormDisabledScope disabled={readOnly}>
          {sections.includes('basic') && (
            <>
              <FormPartBasic
                form={group}
                fields={{ name: 'name', desc: 'desc', labels: 'labels' }}
              />
              <FormSection legend={t('form.services.settings')}>
                <group.AppField name="enable_websocket">
                  {(f) => (
                    <f.SwitchField
                      label={t('form.services.enableWebsocket')}
                      disabled={readOnly}
                    />
                  )}
                </group.AppField>
                <group.AppField name="hosts">
                  {(f) => (
                    <f.TagsField
                      {...optional}
                      label={t('form.services.hosts')}
                    />
                  )}
                </group.AppField>
                <AdvancedSection filled={!!group.state.values.script}>
                  <group.AppField name="script">
                    {(f) => (
                      <f.TextField
                        {...optional}
                        label={t('form.services.script')}
                      />
                    )}
                  </group.AppField>
                </AdvancedSection>
              </FormSection>
            </>
          )}
          {sections.includes('upstream') && (
            <FormSectionUpstream
              form={group}
              fields={{ upstream_id: 'upstream_id', upstream: 'upstream' }}
              readOnly={readOnly}
            />
          )}
        </FormDisabledScope>
        {/* Not inside the disabled scope: a disabled fieldset would also
            disable the search of the plugins. */}
        {sections.includes('plugins') && (
          <FormSectionPlugins
            form={group}
            fields={{ plugins: 'plugins' }}
            readOnly={readOnly}
          />
        )}
      </>
    );
  },
});
