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
import { Button, SelectItem } from '@api7/ui-components';
import { Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { withFieldGroup } from '@/components/form';
import { FormDisabledScope } from '@/components/form/FormDisabledScope';
import { APISIX } from '@/types/schema/apisix';

import { FormDisabledHint } from '../FormDisabledHint';
import { FormPartBasic } from '../FormPartBasic';
import { FormSection } from '../FormSection';

type SSLValues = {
  name?: string;
  desc?: string;
  labels?: Record<string, string>;
  status?: 0 | 1;
  type?: 'server' | 'client';
  ssl_protocols?: ('TLSv1.1' | 'TLSv1.2' | 'TLSv1.3')[];
  sni?: string;
  snis?: string[];
  cert?: string;
  key?: string;
  // Not optional, so that the pairs can be added and removed. A stored SSL
  // without them holds undefined at run time, which the code accepts.
  certs: string[];
  keys: string[];
  __clientEnabled?: boolean;
  client?: { ca?: string; depth?: number; skip_mtls_uri_regex?: string[] };
};

const sslTypes = APISIX.SSLType.options.map((o) => o.value);
const protocols = APISIX.SSLProtocols.options.map((o) => o.value);

/** The fields of an SSL. */
export const FormPartSSL = withFieldGroup({
  defaultValues: {} as SSLValues,
  props: {} as { readOnly?: boolean },
  render: function FormPartSSLRender({ group, readOnly = false }) {
    const { t } = useTranslation();
    const pre = 'form.ssls';
    const keyProps = {
      placeholder: t(`${pre}.keyHidden`),
      description: t(`${pre}.keyHint`),
    };
    return (
      <FormDisabledScope disabled={readOnly}>
        <FormPartBasic
          form={group}
          fields={{
            name: 'name',
            desc: 'desc',
            labels: 'labels',
            status: 'status',
          }}
          showName={false}
          showDesc={false}
          showStatus
        />
        <group.AppField name="type">
          {(f) => (
            <f.SelectField
              label={t(`${pre}.type`)}
              placeholder={sslTypes[0]}
              items={sslTypes.map((v) => ({ value: v, label: v }))}
            >
              {sslTypes.map((v) => (
                <SelectItem key={v} value={v}>
                  {v}
                </SelectItem>
              ))}
            </f.SelectField>
          )}
        </group.AppField>
        <group.AppField name="ssl_protocols">
          {(f) => (
            <f.ComboboxField
              label={t(`${pre}.ssl_protocols`)}
              items={protocols}
              multiple
              disabled={readOnly}
            />
          )}
        </group.AppField>
        <group.AppField name="sni">
          {(f) => (
            <f.TextField label={t(`${pre}.sni`)} placeholder="domain1.com" />
          )}
        </group.AppField>
        <group.AppField name="snis">
          {(f) => (
            <f.TagsField
              label={t(`${pre}.snis`)}
              placeholder="domain1.com, domain2.com"
            />
          )}
        </group.AppField>
        <FormSection legend={t(`${pre}.cert_key_list.title`)}>
          <FormSection>
            <group.AppField name="cert">
              {(f) => <f.TextareaUploadField label={`${t(`${pre}.cert`)} 1`} />}
            </group.AppField>
            <group.AppField name="key">
              {(f) => (
                <f.TextareaUploadField
                  label={`${t(`${pre}.key`)} 1`}
                  {...keyProps}
                />
              )}
            </group.AppField>
          </FormSection>
          <group.AppField name="certs" mode="array">
            {(certs) =>
              (certs.state.value ?? []).map((_, idx) => (
                <FormSection
                  key={idx}
                  legend={
                    !readOnly && (
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => {
                          void group.removeFieldValue('certs', idx);
                          void group.removeFieldValue('keys', idx);
                        }}
                      >
                        <Trash2 aria-hidden />
                        {t(`${pre}.cert_key_list.delete`)}
                      </Button>
                    )
                  }
                >
                  <group.AppField name={`certs[${idx}]`}>
                    {(f) => (
                      <f.TextareaUploadField
                        label={`${t(`${pre}.cert`)} ${idx + 2}`}
                      />
                    )}
                  </group.AppField>
                  <group.AppField name={`keys[${idx}]`}>
                    {(f) => (
                      <f.TextareaUploadField
                        label={`${t(`${pre}.key`)} ${idx + 2}`}
                        {...keyProps}
                      />
                    )}
                  </group.AppField>
                </FormSection>
              ))
            }
          </group.AppField>
          {!readOnly && (
            <Button
              className="mt-4 w-full"
              size="sm"
              variant="outline"
              onClick={() => {
                group.pushFieldValue('certs', '');
                group.pushFieldValue('keys', '');
              }}
            >
              {t(`${pre}.cert_key_list.add`)}
            </Button>
          )}
        </FormSection>
        <FormSection
          legend={t(`${pre}.client.title`)}
          extra={
            <group.AppField name="__clientEnabled">
              {(f) => (
                <f.SwitchField
                  aria-label={t(`${pre}.client.title`)}
                  disabled={readOnly}
                />
              )}
            </group.AppField>
          }
        >
          <group.Subscribe selector={(s) => s.values.__clientEnabled}>
            {(enabled) =>
              enabled ? (
                <>
                  <group.AppField name="client.ca">
                    {(f) => <f.TextareaField label={t(`${pre}.client.ca`)} />}
                  </group.AppField>
                  <group.AppField name="client.depth">
                    {(f) => (
                      <f.NumberField
                        label={t(`${pre}.client.depth`)}
                        min={0}
                        integer
                      />
                    )}
                  </group.AppField>
                  {/* A list of URI regexes. A regex can contain a comma, for
                      example the quantifier {1,3}, so the field does not split
                      on it. */}
                  <group.AppField name="client.skip_mtls_uri_regex">
                    {(f) => (
                      <f.TagsField
                        label={t(`${pre}.client.skipMtlsUriRegex`)}
                      />
                    )}
                  </group.AppField>
                </>
              ) : (
                <FormDisabledHint />
              )
            }
          </group.Subscribe>
        </FormSection>
      </FormDisabledScope>
    );
  },
});
