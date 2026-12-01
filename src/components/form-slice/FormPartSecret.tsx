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
import { SelectItem,Separator } from '@api7/ui-components';
import { useTranslation } from 'react-i18next';

import { withForm } from '@/components/form';

import { FormSection } from './FormSection';
import { type SecretFormValues, secretManagers } from './secret-form';

const managerItems = secretManagers.map((m) => ({ label: m, value: m }));

type SecretPartProps = { readOnlyManager?: boolean };

/**
 * The manager and the configuration of that manager. Fields of the managers
 * that are not selected keep their values while the user switches back and
 * forth, and the submit schema drops them, because it only keeps the fields
 * of the selected manager.
 */
export const FormPartSecret = withForm({
  defaultValues: {} as SecretFormValues,
  props: {} as SecretPartProps,
  render: function FormPartSecretRender({ form, readOnlyManager }) {
    const { t } = useTranslation();

    return (
      <>
        <FormSection
          legend={t('form.secrets.manager')}
          disabled={readOnlyManager}
        >
          <form.AppField name="manager">
            {(field) => (
              <field.SelectField
                label={t('form.secrets.manager')}
                items={managerItems}
              >
                {secretManagers.map((manager) => (
                  <SelectItem key={manager} value={manager}>
                    {manager}
                  </SelectItem>
                ))}
              </field.SelectField>
            )}
          </form.AppField>
        </FormSection>
        <FormSection legend={t('form.secrets.managerConfig')}>
          <form.Subscribe selector={(s) => s.values.manager}>
            {(manager) => (
              <>
                {manager === 'vault' && (
                  <>
                    <form.AppField name="uri">
                      {(f) => (
                        <f.TextField label={t('form.secrets.vault.uri')} />
                      )}
                    </form.AppField>
                    <form.AppField name="prefix">
                      {(f) => (
                        <f.TextField label={t('form.secrets.vault.prefix')} />
                      )}
                    </form.AppField>
                    <form.AppField name="token">
                      {(f) => (
                        <f.PasswordField
                          label={t('form.secrets.vault.token')}
                        />
                      )}
                    </form.AppField>
                    <form.AppField name="namespace">
                      {(f) => (
                        <f.TextField
                          label={t('form.secrets.vault.namespace')}
                        />
                      )}
                    </form.AppField>
                  </>
                )}
                {manager === 'aws' && (
                  <>
                    <form.AppField name="access_key_id">
                      {(f) => (
                        <f.PasswordField
                          label={t('form.secrets.aws.access_key_id')}
                        />
                      )}
                    </form.AppField>
                    <form.AppField name="secret_access_key">
                      {(f) => (
                        <f.PasswordField
                          label={t('form.secrets.aws.secret_access_key')}
                        />
                      )}
                    </form.AppField>
                    <form.AppField name="session_token">
                      {(f) => (
                        <f.PasswordField
                          label={t('form.secrets.aws.session_token')}
                        />
                      )}
                    </form.AppField>
                    <form.AppField name="region">
                      {(f) => (
                        <f.TextField label={t('form.secrets.aws.region')} />
                      )}
                    </form.AppField>
                    <form.AppField name="endpoint_url">
                      {(f) => (
                        <f.TextField
                          label={t('form.secrets.aws.endpoint_url')}
                        />
                      )}
                    </form.AppField>
                  </>
                )}
                {manager === 'gcp' && (
                  <>
                    {/* The switch shows off for an unset value, so make the
                        value explicit, which is what the form always sent. */}
                    <form.AppField name="ssl_verify" defaultValue={false}>
                      {(f) => (
                        <f.SwitchField
                          label={t('form.secrets.gcp.ssl_verify')}
                        />
                      )}
                    </form.AppField>
                    <FormSection legend={t('form.secrets.gcp.auth')}>
                      <form.AppField name="auth_file">
                        {(f) => (
                          <f.TextField
                            label={t('form.secrets.gcp.auth_file')}
                          />
                        )}
                      </form.AppField>
                      <div className="my-2 flex items-center gap-3 text-sm text-muted-foreground">
                        <Separator className="flex-1" aria-hidden="true" />
                        {t('or')}
                        <Separator className="flex-1" aria-hidden="true" />
                      </div>
                      <FormSection legend={t('form.secrets.gcp.auth_config')}>
                        <form.AppField name="auth_config.client_email">
                          {(f) => (
                            <f.TextField
                              label={t('form.secrets.gcp.client_email')}
                            />
                          )}
                        </form.AppField>
                        <form.AppField name="auth_config.private_key">
                          {(f) => (
                            <f.PasswordField
                              label={t('form.secrets.gcp.private_key')}
                            />
                          )}
                        </form.AppField>
                        <form.AppField name="auth_config.project_id">
                          {(f) => (
                            <f.TextField
                              label={t('form.secrets.gcp.project_id')}
                            />
                          )}
                        </form.AppField>
                        <form.AppField name="auth_config.token_uri">
                          {(f) => (
                            <f.TextField
                              label={t('form.secrets.gcp.token_uri')}
                            />
                          )}
                        </form.AppField>
                        <form.AppField name="auth_config.scope">
                          {(f) => (
                            <f.TagsField
                              label={t('form.secrets.gcp.scope')}
                            />
                          )}
                        </form.AppField>
                        <form.AppField name="auth_config.entries_uri">
                          {(f) => (
                            <f.TextField
                              label={t('form.secrets.gcp.entries_uri')}
                            />
                          )}
                        </form.AppField>
                      </FormSection>
                    </FormSection>
                  </>
                )}
              </>
            )}
          </form.Subscribe>
        </FormSection>
      </>
    );
  },
});
