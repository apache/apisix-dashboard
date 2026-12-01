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
import type { TFunction } from 'i18next';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { withFieldGroup } from '@/components/form';

import { FormSection, type FormSectionProps } from './FormSection';

type BasicValues = {
  name?: string;
  desc?: string;
  labels?: Record<string, string>;
  status?: 0 | 1;
};

const statusItems = (t: TFunction) =>
  ([0, 1] as const).map((value) => ({
    value,
    label: t(`form.basic.statusOption.${value}`),
  }));

export type FormPartBasicProps = Omit<FormSectionProps, 'form'> & {
  /** Rendered at the top of the section, before the name. */
  before?: ReactNode;
  /** Rendered at the bottom of the section, after the status. */
  after?: ReactNode;
  showStatus?: boolean;
  showName?: boolean;
  showDesc?: boolean;
  showLabels?: boolean;
};

/**
 * The name, description and labels that most resources have, and the status
 * with `showStatus`. Bind it with
 * `fields={{ name: 'name', desc: 'desc', labels: 'labels' }}`, and add
 * `status: 'status'` when the status is shown.
 */
export const FormPartBasic = withFieldGroup({
  defaultValues: {} as BasicValues,
  props: {} as FormPartBasicProps,
  render: function FormPartBasicRender({
    group,
    before,
    after,
    showStatus = false,
    showName = true,
    showDesc = true,
    showLabels = true,
    ...sectionProps
  }) {
    const { t } = useTranslation();
    return (
      <FormSection legend={t('form.basic.title')} {...sectionProps}>
        {before}
        {showName && (
          <group.AppField name="name">
            {(field) => <field.TextField label={t('form.basic.name')} />}
          </group.AppField>
        )}
        {showDesc && (
          <group.AppField name="desc">
            {(field) => <field.TextareaField label={t('form.basic.desc')} />}
          </group.AppField>
        )}
        {showLabels && (
          <group.AppField name="labels">
            {(field) => <field.LabelsField />}
          </group.AppField>
        )}
        {showStatus && (
          <group.AppField name="status">
            {(field) => (
              <field.SelectField
                label={t('form.basic.status')}
                placeholder={t('form.basic.statusOption.1')}
                items={statusItems(t)}
              >
                {statusItems(t).map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </field.SelectField>
            )}
          </group.AppField>
        )}
        {after}
      </FormSection>
    );
  },
});
