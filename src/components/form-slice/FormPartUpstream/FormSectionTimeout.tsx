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
import { useFormCards, useOptional } from '@/components/form/form-cards';

import { FormSection } from '../FormSection';
import { ToggleSection } from '../ToggleSection';

type TimeoutValues = {
  timeout?: { connect?: number; send?: number; read?: number };
};

/**
 * The connect, send and read timeouts, in seconds. An upstream and a route
 * both have them. Bind it with `fields={{ timeout: 'timeout' }}`.
 */
export const FormSectionTimeout = withFieldGroup({
  defaultValues: {} as TimeoutValues,
  render: function FormSectionTimeoutRender({ group }) {
    const { t } = useTranslation();
    const pre = 'form.upstreams.timeout';
    const cards = useFormCards();
    const optional = useOptional();
    const fields = (['connect', 'send', 'read'] as const).map((key) => (
      <group.AppField key={key} name={`timeout.${key}`}>
        {(f) => (
          <f.NumberField {...optional} label={t(`${pre}.${key}`)} unit="s" />
        )}
      </group.AppField>
    ));
    if (!cards) {
      return <FormSection legend={t(`${pre}.title`)}>{fields}</FormSection>;
    }
    return (
      <group.Subscribe
        selector={(s) =>
          Object.values(s.values.timeout ?? {}).some((v) => v !== undefined)
        }
      >
        {(filled) => (
          <ToggleSection
            title={t(`${pre}.title`)}
            filled={filled}
            take={() => {
              const taken = group.state.values.timeout;
              group.setFieldValue('timeout', undefined);
              return taken;
            }}
            restore={(taken) => group.setFieldValue('timeout', taken)}
          >
            {fields}
          </ToggleSection>
        )}
      </group.Subscribe>
    );
  },
});
