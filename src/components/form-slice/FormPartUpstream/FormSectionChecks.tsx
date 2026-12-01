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
import { SelectItem } from '@api7/ui-components';
import { useTranslation } from 'react-i18next';

import { withFieldGroup } from '@/components/form';
import { APISIX } from '@/types/schema/apisix';

import { FormSection } from '../FormSection';
import type { UpstreamFormValues } from './schema';

type ChecksValues = Pick<
  UpstreamFormValues,
  'checks' | '__checksEnabled' | '__checksPassiveEnabled'
>;

const typeItems = (options: readonly { value: string }[]) =>
  options.map((o) => ({ label: o.value, value: o.value }));

const Disabled = () => {
  const { t } = useTranslation();
  return <p className="m-0 text-sm text-muted-foreground">{t('form.disabled')}</p>;
};

/**
 * The health checks. The two switches decide what is sent: the fields of a
 * section that is switched off keep their values in the form, and
 * `produceRmDisabledChecks` drops them on submit.
 */
export const FormSectionChecks = withFieldGroup({
  defaultValues: {} as ChecksValues,
  props: {} as { readOnly?: boolean },
  render: function FormSectionChecksRender({ group, readOnly = false }) {
    const { t } = useTranslation();
    const pre = 'form.upstreams.checks';
    const activeTypes = APISIX.UpstreamHealthCheckActiveType.options;
    const passiveTypes = APISIX.UpstreamHealthCheckPassiveType.options;

    const statuses = (
      name:
        | 'checks.active.healthy.http_statuses'
        | 'checks.active.unhealthy.http_statuses'
        | 'checks.passive.healthy.http_statuses'
        | 'checks.passive.unhealthy.http_statuses',
      label: string
    ) => (
      <group.AppField name={name}>
        {(f) => <f.TagsField label={label} valueType="number" />}
      </group.AppField>
    );

    return (
      <FormSection
        legend={t(`${pre}.title`)}
        extra={
          <group.AppField name="__checksEnabled">
            {(f) => <f.SwitchField
                aria-label={t(`${pre}.title`)}
                disabled={readOnly}
              />}
          </group.AppField>
        }
      >
        <group.Subscribe selector={(s) => s.values.__checksEnabled}>
          {(enabled) =>
            !enabled ? (
              <Disabled />
            ) : (
              <>
                <FormSection legend={t(`${pre}.active.title`)}>
                  <group.AppField name="checks.active.https_verify_certificate">
                    {(f) => (
                      <f.SwitchField
                        label={t(`${pre}.active.https_verify_certificate`)}
                        disabled={readOnly}
                      />
                    )}
                  </group.AppField>
                  <group.AppField
                    name="checks.active.type"
                    defaultValue={activeTypes[0].value}
                  >
                    {(f) => (
                      <f.SelectField
                        label={t(`${pre}.active.type`)}
                        placeholder={activeTypes[0].value}
                        items={typeItems(activeTypes)}
                      >
                        {activeTypes.map((o) => (
                          <SelectItem key={o.value} value={o.value}>
                            {o.value}
                          </SelectItem>
                        ))}
                      </f.SelectField>
                    )}
                  </group.AppField>
                  <group.AppField name="checks.active.timeout">
                    {(f) => (
                      <f.NumberField label={t(`${pre}.active.timeout`)} unit="s" />
                    )}
                  </group.AppField>
                  <group.AppField name="checks.active.concurrency">
                    {(f) => (
                      <f.NumberField
                        label={t(`${pre}.active.concurrency`)}
                        integer
                      />
                    )}
                  </group.AppField>
                  <group.AppField name="checks.active.host">
                    {(f) => <f.TextField label={t(`${pre}.active.host`)} />}
                  </group.AppField>
                  <group.AppField name="checks.active.port">
                    {(f) => (
                      <f.NumberField label={t(`${pre}.active.port`)} integer />
                    )}
                  </group.AppField>
                  <group.AppField name="checks.active.http_path">
                    {(f) => (
                      <f.TextField label={t(`${pre}.active.http_path`)} />
                    )}
                  </group.AppField>
                  <group.AppField name="checks.active.http_request_headers">
                    {(f) => (
                      <f.TagsField
                        label={t(`${pre}.active.http_request_headers`)}
                      />
                    )}
                  </group.AppField>
                  <FormSection legend={t(`${pre}.active.healthy.title`)}>
                    <group.AppField name="checks.active.healthy.interval">
                      {(f) => (
                        <f.NumberField
                          label={t(`${pre}.active.healthy.interval`)}
                          unit="s"
                        />
                      )}
                    </group.AppField>
                    <group.AppField name="checks.active.healthy.successes">
                      {(f) => (
                        <f.NumberField
                          label={t(`${pre}.active.healthy.successes`)}
                          integer
                        />
                      )}
                    </group.AppField>
                    {statuses(
                      'checks.active.healthy.http_statuses',
                      t(`${pre}.active.healthy.http_statuses`)
                    )}
                  </FormSection>
                  <FormSection legend={t(`${pre}.active.unhealthy.title`)}>
                    <group.AppField name="checks.active.unhealthy.interval">
                      {(f) => (
                        <f.NumberField
                          label={t(`${pre}.active.unhealthy.interval`)}
                          unit="s"
                        />
                      )}
                    </group.AppField>
                    <group.AppField name="checks.active.unhealthy.http_failures">
                      {(f) => (
                        <f.NumberField
                          label={t(`${pre}.active.unhealthy.http_failures`)}
                          integer
                        />
                      )}
                    </group.AppField>
                    <group.AppField name="checks.active.unhealthy.tcp_failures">
                      {(f) => (
                        <f.NumberField
                          label={t(`${pre}.active.unhealthy.tcp_failures`)}
                          integer
                        />
                      )}
                    </group.AppField>
                    <group.AppField name="checks.active.unhealthy.timeouts">
                      {(f) => (
                        <f.NumberField
                          label={t(`${pre}.active.unhealthy.timeouts`)}
                          integer
                        />
                      )}
                    </group.AppField>
                    {statuses(
                      'checks.active.unhealthy.http_statuses',
                      t(`${pre}.active.unhealthy.http_statuses`)
                    )}
                  </FormSection>
                </FormSection>
                <FormSection
                  legend={t(`${pre}.passive.title`)}
                  extra={
                    <group.AppField name="__checksPassiveEnabled">
                      {(f) => (
                        <f.SwitchField
                          aria-label={t(`${pre}.passive.title`)}
                          disabled={readOnly}
                        />
                      )}
                    </group.AppField>
                  }
                >
                  <group.Subscribe
                    selector={(s) => s.values.__checksPassiveEnabled}
                  >
                    {(passive) =>
                      !passive ? (
                        <Disabled />
                      ) : (
                        <>
                          <group.AppField
                            name="checks.passive.type"
                            defaultValue={passiveTypes[0].value}
                          >
                            {(f) => (
                              <f.SelectField
                                label={t(`${pre}.passive.type`)}
                                placeholder={passiveTypes[0].value}
                                items={typeItems(passiveTypes)}
                              >
                                {passiveTypes.map((o) => (
                                  <SelectItem key={o.value} value={o.value}>
                                    {o.value}
                                  </SelectItem>
                                ))}
                              </f.SelectField>
                            )}
                          </group.AppField>
                          <FormSection
                            legend={t(`${pre}.passive.healthy.title`)}
                          >
                            <group.AppField name="checks.passive.healthy.successes">
                              {(f) => (
                                <f.NumberField
                                  label={t(`${pre}.passive.healthy.successes`)}
                                  integer
                                />
                              )}
                            </group.AppField>
                            {statuses(
                              'checks.passive.healthy.http_statuses',
                              t(`${pre}.passive.healthy.http_statuses`)
                            )}
                          </FormSection>
                          <FormSection
                            legend={t(`${pre}.passive.unhealthy.title`)}
                          >
                            <group.AppField name="checks.passive.unhealthy.http_failures">
                              {(f) => (
                                <f.NumberField
                                  label={t(
                                    `${pre}.passive.unhealthy.http_failures`
                                  )}
                                  integer
                                />
                              )}
                            </group.AppField>
                            <group.AppField name="checks.passive.unhealthy.tcp_failures">
                              {(f) => (
                                <f.NumberField
                                  label={t(
                                    `${pre}.passive.unhealthy.tcp_failures`
                                  )}
                                  integer
                                />
                              )}
                            </group.AppField>
                            <group.AppField name="checks.passive.unhealthy.timeouts">
                              {(f) => (
                                <f.NumberField
                                  label={t(`${pre}.passive.unhealthy.timeouts`)}
                                  integer
                                />
                              )}
                            </group.AppField>
                            {statuses(
                              'checks.passive.unhealthy.http_statuses',
                              t(`${pre}.passive.unhealthy.http_statuses`)
                            )}
                          </FormSection>
                        </>
                      )
                    }
                  </group.Subscribe>
                </FormSection>
              </>
            )
          }
        </group.Subscribe>
      </FormSection>
    );
  },
});
