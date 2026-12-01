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
import { SelectGroup, SelectGroupLabel, SelectItem } from '@api7/ui-components';
import { useTranslation } from 'react-i18next';

import { withFieldGroup } from '@/components/form';
import { FormDisabledScope } from '@/components/form/FormDisabledScope';
import { APISIX } from '@/types/schema/apisix';

import { FormOrDivider } from '../FormOrDivider';
import { FormPartBasic } from '../FormPartBasic';
import { FormSection } from '../FormSection';
import { FormSectionChecks } from './FormSectionChecks';
import type { UpstreamFormValues } from './schema';

const options = (opts: readonly { value: string }[]) =>
  opts.map((o) => ({ label: o.value, value: o.value }));

const schemeGroups = [
  { label: 'L7', values: APISIX.UpstreamSchemeL7.options.map((o) => o.value) },
  { label: 'L4', values: APISIX.UpstreamSchemeL4.options.map((o) => o.value) },
  { label: 'Specific', values: [APISIX.UpstreamSchemeSpecific.value] },
];

type UpstreamPartProps = { readOnly?: boolean };

/**
 * The fields of an upstream. Bind it with `fields="<name of the object>"`,
 * or with a prefix such as `upstream` for the inline upstream of a route. The
 * health check switches `__checksEnabled` and `__checksPassiveEnabled` are
 * part of the values: start from `withUpstreamDefaults` and
 * `produceToUpstreamForm`, and send with `produceRmDisabledChecks`.
 */
export const FormPartUpstream = withFieldGroup({
  defaultValues: {} as UpstreamFormValues,
  props: {} as UpstreamPartProps,
  render: function FormPartUpstreamRender({ group, readOnly = false }) {
    const { t } = useTranslation();
    const pre = 'form.upstreams';
    const balancers = APISIX.UpstreamBalancer.options;
    const hashOns = APISIX.UpstreamHashOn.options;
    const passHosts = APISIX.UpstreamPassHost.options;

    return (
      <FormDisabledScope disabled={readOnly}>
        <FormPartBasic
          form={group}
          fields={{ name: 'name', desc: 'desc', labels: 'labels' }}
        />
        <FormSection legend={t(`${pre}.findUpstreamFrom`)}>
          <FormSection legend={t(`${pre}.nodes.title`)}>
            <group.AppField name="nodes">
              {(f) => <f.NodesField readOnly={readOnly} />}
            </group.AppField>
          </FormSection>
          <FormOrDivider />
          <FormSection legend={t(`${pre}.serviceDiscovery.title`)}>
            <group.AppField name="service_name">
              {(f) => <f.TextField label={t(`${pre}.serviceName.title`)} />}
            </group.AppField>
            <group.AppField name="discovery_type">
              {(f) => (
                <f.TextField label={t(`${pre}.discoveryType.title`)} />
              )}
            </group.AppField>
            <group.AppField name="discovery_args">
              {(f) => (
                <f.JsonObjectField label={t(`${pre}.discoveryArgs.title`)} />
              )}
            </group.AppField>
          </FormSection>
        </FormSection>
        <FormSection legend={t(`${pre}.connectionConfiguration`)}>
          <group.AppField name="scheme">
            {(f) => (
              <f.SelectField
                label={t(`${pre}.scheme`)}
                placeholder={APISIX.UpstreamSchemeL7.options[0].value}
                items={schemeGroups.flatMap((g) =>
                  g.values.map((v) => ({ label: v, value: v }))
                )}
              >
                {schemeGroups.map((g) => (
                  <SelectGroup key={g.label}>
                    <SelectGroupLabel>{g.label}</SelectGroupLabel>
                    {g.values.map((v) => (
                      <SelectItem key={v} value={v}>
                        {v}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                ))}
              </f.SelectField>
            )}
          </group.AppField>
          <FormSection legend={t(`${pre}.loadBalancing`)}>
            <group.AppField name="type">
              {(f) => (
                <f.SelectField
                  label={t(`${pre}.type`)}
                  placeholder={balancers[0].value}
                  items={options(balancers)}
                >
                  {balancers.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.value}
                    </SelectItem>
                  ))}
                </f.SelectField>
              )}
            </group.AppField>
            <group.AppField name="hash_on">
              {(f) => (
                <f.SelectField
                  label={t(`${pre}.hashOn`)}
                  placeholder={hashOns[0].value}
                  description={t(`${pre}.hashOnDesc`)}
                  items={options(hashOns)}
                >
                  {hashOns.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.value}
                    </SelectItem>
                  ))}
                </f.SelectField>
              )}
            </group.AppField>
            <group.AppField name="key">
              {(f) => (
                <f.TextField
                  label={t(`${pre}.key`)}
                  description={t(`${pre}.keyDesc`)}
                />
              )}
            </group.AppField>
          </FormSection>
          <FormSection legend={t(`${pre}.passHost`)}>
            <group.AppField name="pass_host">
              {(f) => (
                <f.SelectField
                  label={t(`${pre}.passHost`)}
                  placeholder={passHosts[0].value}
                  items={options(passHosts)}
                >
                  {passHosts.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.value}
                    </SelectItem>
                  ))}
                </f.SelectField>
              )}
            </group.AppField>
            <group.AppField name="upstream_host">
              {(f) => (
                <f.TextField
                  label={t(`${pre}.upstreamHost`)}
                  description={t(`${pre}.upstreamHostDesc`)}
                />
              )}
            </group.AppField>
          </FormSection>
          <FormSection legend={t(`${pre}.retry`)}>
            <group.AppField name="retries">
              {(f) => <f.NumberField label={t(`${pre}.retries`)} integer />}
            </group.AppField>
            <group.AppField name="retry_timeout">
              {(f) => (
                <f.NumberField
                  label={t(`${pre}.retryTimeout`)}
                  unit="s"
                  integer
                />
              )}
            </group.AppField>
          </FormSection>
          <FormSection legend={t(`${pre}.timeout.title`)}>
            <group.AppField name="timeout.connect">
              {(f) => (
                <f.NumberField label={t(`${pre}.timeout.connect`)} unit="s" />
              )}
            </group.AppField>
            <group.AppField name="timeout.send">
              {(f) => (
                <f.NumberField label={t(`${pre}.timeout.send`)} unit="s" />
              )}
            </group.AppField>
            <group.AppField name="timeout.read">
              {(f) => (
                <f.NumberField label={t(`${pre}.timeout.read`)} unit="s" />
              )}
            </group.AppField>
          </FormSection>
          <FormSection legend={t(`${pre}.keepalivePool.title`)}>
            <group.AppField name="keepalive_pool.size">
              {(f) => <f.NumberField label={t(`${pre}.keepalivePool.size`)} />}
            </group.AppField>
            <group.AppField name="keepalive_pool.idle_timeout">
              {(f) => (
                <f.NumberField
                  label={t(`${pre}.keepalivePool.idleTimeout`)}
                  unit="s"
                />
              )}
            </group.AppField>
            <group.AppField name="keepalive_pool.requests">
              {(f) => (
                <f.NumberField
                  label={t(`${pre}.keepalivePool.requests`)}
                  integer
                />
              )}
            </group.AppField>
          </FormSection>
          <FormSection legend={t(`${pre}.tls.title`)}>
            <group.AppField name="tls.verify">
              {(f) => <f.SwitchField
                  label={t(`${pre}.tls.verify`)}
                  disabled={readOnly}
                />}
            </group.AppField>
            <FormSection legend={t(`${pre}.tls.clientCertKeyPair`)}>
              <group.AppField name="tls.client_cert">
                {(f) => (
                  <f.TextareaUploadField label={t(`${pre}.tls.clientCert`)} />
                )}
              </group.AppField>
              <group.AppField name="tls.client_key">
                {(f) => (
                  <f.TextareaUploadField label={t(`${pre}.tls.clientKey`)} />
                )}
              </group.AppField>
              <FormOrDivider />
              <group.AppField name="tls.client_cert_id">
                {(f) => (
                  <f.TextField label={t(`${pre}.tls.clientCertId`)} />
                )}
              </group.AppField>
            </FormSection>
          </FormSection>
        </FormSection>
        <FormSectionChecks
          form={group}
          readOnly={readOnly}
          fields={{
            checks: 'checks',
            __checksEnabled: '__checksEnabled',
            __checksPassiveEnabled: '__checksPassiveEnabled',
          }}
        />
      </FormDisabledScope>
    );
  },
});
