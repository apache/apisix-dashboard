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
import { withFieldGroup } from '@/components/form';
import { FormDisabledScope } from '@/components/form/FormDisabledScope';

import { FormPartBasic } from './FormPartBasic';
import { FormSectionPlugins } from './FormSectionPlugins';

type CredentialValues = {
  desc?: string;
  labels?: Record<string, string>;
  plugins?: Record<string, object>;
};

/**
 * The fields of a consumer credential. Its plugins are the authentication
 * plugins, so the editor uses the consumer schema of every plugin.
 */
export const FormPartCredential = withFieldGroup({
  defaultValues: {} as CredentialValues,
  props: {} as { readOnly?: boolean },
  render: function FormPartCredentialRender({
    group,
    readOnly = false,
  }) {
    return (
      <>
        <FormDisabledScope disabled={readOnly}>
          <FormPartBasic
            form={group}
            fields={{ desc: 'desc', labels: 'labels' }}
            showName={false}
          />
        </FormDisabledScope>
        {/* Not inside the disabled scope: a disabled fieldset would also
            disable the buttons that open a plugin for viewing. */}
        <FormSectionPlugins
          form={group}
          fields={{ plugins: 'plugins' }}
          readOnly={readOnly}
          schema="consumer_schema"
        />
      </>
    );
  },
});
