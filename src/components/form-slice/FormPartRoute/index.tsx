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
import { FormDisabledScope } from '@/components/form/FormDisabledScope';
import { APISIX } from '@/types/schema/apisix';

import { FormPartBasic } from '../FormPartBasic';
import { FormSectionTimeout } from '../FormPartUpstream/FormSectionTimeout';
import type { UpstreamFormValues } from '../FormPartUpstream/schema';
import { FormSection } from '../FormSection';
import { FormSectionPlugins } from '../FormSectionPlugins';
import { FormSectionUpstream } from '../FormSectionUpstream';

type RouteValues = {
  name?: string;
  desc?: string;
  labels?: Record<string, string>;
  status?: 0 | 1;
  priority?: number;
  methods?: string[];
  enable_websocket?: boolean;
  uri?: string;
  uris?: string[];
  host?: string;
  hosts?: string[];
  remote_addr?: string;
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
  /** Keeps the service id read only while the rest can be edited. */
  serviceIdReadOnly?: boolean;
};

const methods = APISIX.HttpMethod.options.map((o) => o.value);

/** The fields of a route. */
export const FormPartRoute = withFieldGroup({
  defaultValues: {} as RouteValues,
  props: {} as RoutePartProps,
  render: function FormPartRouteRender({
    group,
    readOnly = false,
    serviceIdReadOnly = false,
  }) {
    const { t } = useTranslation();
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
                  <f.NumberField label={t('form.routes.priority')} integer />
                )}
              </group.AppField>
            }
          />
          <FormSection legend={t('form.routes.matchRules')}>
            <group.AppField name="methods">
              {(f) => (
                <f.ComboboxField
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
            <group.AppField name="uri">
              {(f) => <f.TextField label={t('form.routes.uri')} />}
            </group.AppField>
            <group.AppField name="uris">
              {(f) => <f.TagsField label={t('form.routes.uris')} />}
            </group.AppField>
            <group.AppField name="host">
              {(f) => <f.TextField label={t('form.routes.host')} />}
            </group.AppField>
            <group.AppField name="hosts">
              {(f) => <f.TagsField label={t('form.routes.hosts')} />}
            </group.AppField>
            <group.AppField name="remote_addr">
              {(f) => <f.TextField label={t('form.routes.remoteAddr')} />}
            </group.AppField>
            <group.AppField name="remote_addrs">
              {(f) => <f.TagsField label={t('form.routes.remoteAddrs')} />}
            </group.AppField>
            <group.AppField name="vars">
              {(f) => (
                <f.JsonEditorField
                  label={t('form.routes.vars')}
                  readOnly={readOnly}
                />
              )}
            </group.AppField>
            <group.AppField name="filter_func">
              {(f) => <f.TextareaField label={t('form.routes.filterFunc')} />}
            </group.AppField>
          </FormSection>
          <FormSection
            legend={t('form.routes.service')}
            disabled={serviceIdReadOnly}
          >
            <group.AppField name="service_id">
              {(f) => (
                <f.ResourceRefField
                  resource="services"
                  label={t('form.upstreams.serviceId')}
                />
              )}
            </group.AppField>
          </FormSection>
          <FormSectionTimeout form={group} fields={{ timeout: 'timeout' }} />
          <FormSectionUpstream
            form={group}
            fields={{ upstream_id: 'upstream_id', upstream: 'upstream' }}
            readOnly={readOnly}
          />
        </FormDisabledScope>
        {/* Not inside the disabled scope: a disabled fieldset would also
            disable the buttons that open a plugin for viewing. */}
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
