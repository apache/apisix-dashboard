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
import { FORM_BLOCK } from '@/components/form/rows';

import { FormPartBasic } from '../FormPartBasic';
import type { UpstreamFormValues } from '../FormPartUpstream/schema';
import { FormSection } from '../FormSection';
import { FormSectionPlugins } from '../FormSectionPlugins';
import { FormSectionService } from '../FormSectionService';
import { FormSectionUpstream } from '../FormSectionUpstream';

type StreamRouteValues = {
  name?: string;
  desc?: string;
  labels?: Record<string, string>;
  server_addr?: string;
  server_port?: number;
  remote_addr?: string;
  snis?: string[];
  tls_passthrough?: boolean;
  service_id?: string | number;
  upstream_id?: string | number;
  upstream?: UpstreamFormValues;
  plugins?: Record<string, object>;
  protocol?: {
    name?: string;
    superior_id?: string | number;
    conf?: Record<string, unknown>;
    logger?: unknown[];
  };
};

type StreamRoutePartProps = {
  /** Leaves the service of a stream route out, which keeps it as it is. */
  hideService?: boolean;
};

/** The fields of a stream route. */
export const FormPartStreamRoute = withFieldGroup({
  defaultValues: {} as StreamRouteValues,
  props: {} as StreamRoutePartProps,
  render: function FormPartStreamRouteRender({
    group,
    hideService = false,
  }) {
    const { t } = useTranslation();
    const serviceId = group.state.values.service_id;
    const pre = 'form.streamRoutes';
    return (
      <>
        <div className={FORM_BLOCK}>
          <FormPartBasic
            form={group}
            fields={{ name: 'name', desc: 'desc', labels: 'labels' }}
          />
          <FormSection legend={t(`${pre}.server`)}>
            <group.AppField name="server_addr">
              {(f) => <f.TextField label={t(`${pre}.serverAddr`)} />}
            </group.AppField>
            <group.AppField name="server_port">
              {(f) => <f.NumberField label={t(`${pre}.serverPort`)} integer />}
            </group.AppField>
            <group.AppField name="remote_addr">
              {(f) => <f.TextField label={t(`${pre}.remoteAddr`)} />}
            </group.AppField>
            <group.AppField name="snis">
              {(f) => <f.TagsField label={t(`${pre}.snis`)} />}
            </group.AppField>
            <group.AppField name="tls_passthrough">
              {(f) => (
                <f.SwitchField
                  label={t(`${pre}.tlsPassthrough`)}
                  description={t(`${pre}.tlsPassthroughHint`)}
                />
              )}
            </group.AppField>
          </FormSection>
          {!hideService && (
            <FormSectionService
              form={group}
              fields={{ service_id: 'service_id' }}
            />
          )}
          <FormSectionUpstream
            form={group}
            fields={{ upstream_id: 'upstream_id', upstream: 'upstream' }}
            defaultOn={!serviceId}
          />
        </div>
        <FormSectionPlugins
          form={group}
          fields={{ plugins: 'plugins' }}
        />
        <div className={FORM_BLOCK}>
          <FormSection legend={t(`${pre}.protocol.title`)}>
            <group.AppField name="protocol.name">
              {(f) => <f.TextField label={t(`${pre}.protocol.name`)} />}
            </group.AppField>
            <group.AppField name="protocol.superior_id">
              {(f) => (
                <f.ResourceRefField
                  resource="streamRoutes"
                  label={t(`${pre}.protocol.superiorId`)}
                />
              )}
            </group.AppField>
            <group.AppField name="protocol.conf">
              {(f) => <f.JsonObjectField label={t(`${pre}.protocol.conf`)} />}
            </group.AppField>
            <group.AppField name="protocol.logger">
              {(f) => (
                <f.JsonObjectField
                  label={t(`${pre}.protocol.logger`)}
                  array
                />
              )}
            </group.AppField>
          </FormSection>
        </div>
      </>
    );
  },
});
