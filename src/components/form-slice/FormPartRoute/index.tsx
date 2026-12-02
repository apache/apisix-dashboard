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
import { APISIX } from '@/types/schema/apisix';

import { AdvancedSection } from '../AdvancedSection';
import { FormPartBasic } from '../FormPartBasic';
import { FormSectionTimeout } from '../FormPartUpstream/FormSectionTimeout';
import type { UpstreamFormValues } from '../FormPartUpstream/schema';
import { FormSection } from '../FormSection';
import { FormSectionPlugins } from '../FormSectionPlugins';
import { FormSectionService } from '../FormSectionService';
import { FormSectionUpstream } from '../FormSectionUpstream';
import { OnDemandField } from '../OnDemandField';

type RouteValues = {
  name?: string;
  desc?: string;
  labels?: Record<string, string>;
  status?: 0 | 1;
  priority?: number;
  methods?: string[];
  enable_websocket?: boolean;
  uris?: string[];
  hosts?: string[];
  remote_addrs?: string[];
  /** The expressions as JSON text. */
  vars?: string;
  filter_func?: string;
  service_id?: string | number;
  timeout?: { connect?: number; send?: number; read?: number };
  upstream_id?: string | number;
  upstream?: UpstreamFormValues;
  plugin_config_id?: string | number;
  plugins?: Record<string, object>;
};

type RoutePartProps = {
  readOnly?: boolean;
  /** Leaves the service of a route out, which keeps it as it is. */
  hideService?: boolean;
};

const methods = APISIX.HttpMethod.options.map((o) => o.value);

/** The fields of a route. */
export const FormPartRoute = withFieldGroup({
  defaultValues: {} as RouteValues,
  props: {} as RoutePartProps,
  render: function FormPartRouteRender({
    group,
    readOnly = false,
    hideService = false,
  }) {
    const { t } = useTranslation();
    const optional = useOptional();
    const v = group.state.values;
    return (
      <>
        <FormDisabledScope disabled={readOnly}>
          <FormPartBasic
            form={group}
            fields={{
              name: 'name',
              desc: 'desc',
              labels: 'labels',
              status: 'status',
            }}
            showStatus
            after={
              <group.AppField name="priority">
                {(f) => (
                  <f.NumberField
                    {...optional}
                    label={t('form.routes.priority')}
                    integer
                  />
                )}
              </group.AppField>
            }
          />
          <FormSection legend={t('form.routes.matchRules')}>
            <group.AppField name="methods">
              {(f) => (
                <f.ComboboxField
                  {...optional}
                  label={t('form.routes.methods')}
                  items={methods}
                  multiple
                  disabled={readOnly}
                />
              )}
            </group.AppField>
            <group.AppField name="enable_websocket">
              {(f) => (
                <f.SwitchField
                  label={t('form.routes.enableWebsocket')}
                  disabled={readOnly}
                />
              )}
            </group.AppField>
            <group.AppField name="uris">
              {(f) => <f.TagsField label={t('form.routes.uris')} />}
            </group.AppField>
            <group.AppField name="hosts">
              {(f) => (
                <f.TagsField {...optional} label={t('form.routes.hosts')} />
              )}
            </group.AppField>
            <AdvancedSection
              filled={!!(v.remote_addrs?.length || v.vars || v.filter_func)}
            >
              <group.AppField name="remote_addrs">
                {(f) => (
                  <f.TagsField
                    {...optional}
                    label={t('form.routes.remoteAddrs')}
                  />
                )}
              </group.AppField>
              <group.AppField name="vars">
                {(f) => (
                  <OnDemandField
                    label={t('form.routes.vars')}
                    filled={!!f.state.value}
                    disabled={readOnly}
                  >
                    <f.JsonEditorField
                      label={t('form.routes.vars')}
                      readOnly={readOnly}
                    />
                  </OnDemandField>
                )}
              </group.AppField>
              <group.AppField name="filter_func">
                {(f) => (
                  <OnDemandField
                    label={t('form.routes.filterFunc')}
                    filled={!!f.state.value}
                    disabled={readOnly}
                  >
                    <f.TextareaField
                      {...optional}
                      label={t('form.routes.filterFunc')}
                    />
                  </OnDemandField>
                )}
              </group.AppField>
            </AdvancedSection>
          </FormSection>
          {!hideService && (
            <FormSectionService
              form={group}
              fields={{ service_id: 'service_id' }}
            />
          )}
          <FormSectionTimeout form={group} fields={{ timeout: 'timeout' }} />
          <FormSectionUpstream
            form={group}
            fields={{ upstream_id: 'upstream_id', upstream: 'upstream' }}
            readOnly={readOnly}
            defaultOn={!v.service_id}
          />
        </FormDisabledScope>
        {/* Not inside the disabled scope: a disabled fieldset would also
            disable the search of the plugins. */}
        <FormSectionPlugins
          form={group}
          fields={{
            plugin_config_id: 'plugin_config_id',
            plugins: 'plugins',
          }}
          readOnly={readOnly}
          configId
        />
      </>
    );
  },
});
