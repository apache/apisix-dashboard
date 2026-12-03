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

import { FormPartBasic } from './FormPartBasic';
import { FormSectionPlugins } from './FormSectionPlugins';

type ConsumerValues = {
  username: string;
  desc?: string;
  labels?: Record<string, string>;
  group_id?: string | number;
  plugins?: Record<string, object>;
};

/**
 * The fields of a consumer. The username is the key of the consumer, so a
 * stored consumer keeps it read only.
 */
export const FormPartConsumer = withFieldGroup({
  defaultValues: {} as ConsumerValues,
  props: {} as { readOnly?: boolean; readOnlyUsername?: boolean },
  render: function FormPartConsumerRender({
    group,
    readOnlyUsername = false,
    readOnly = false,
  }) {
    const { t } = useTranslation();
    return (
      <>
        <FormDisabledScope disabled={readOnly}>
          <FormPartBasic
            form={group}
            fields={{ desc: 'desc', labels: 'labels' }}
            showName={false}
            after={
              <group.AppField name="group_id">
                {(field) => (
                  <field.ResourceRefField
                    resource="consumerGroups"
                    label={t('form.consumers.groupId')}
                  />
                )}
              </group.AppField>
            }
            before={
              <group.AppField name="username">
                {(field) => (
                  <field.TextField
                    label={t('form.consumers.username')}
                    readOnly={readOnlyUsername}
                  />
                )}
              </group.AppField>
            }
          />
        </FormDisabledScope>
        {/* Not inside the disabled scope: a disabled fieldset would also
            disable the search of the plugins. */}
        <FormSectionPlugins
          form={group}
          fields={{ plugins: 'plugins' }}
          readOnly={readOnly}
        />
      </>
    );
  },
});
