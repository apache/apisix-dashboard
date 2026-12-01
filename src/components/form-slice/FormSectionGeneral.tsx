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
import { Separator } from '@api7/ui-components';
import { useTranslation } from 'react-i18next';

import { withFieldGroup } from '@/components/form';

import { FormDisplayDate } from './FormDisplayDate';
import { FormSection } from './FormSection';

// The id schema accepts a number and turns it into a string on submit.
type GeneralValues = {
  id?: string | number;
  create_time?: number;
  update_time?: number;
};

export type FormSectionGeneralProps = {
  /** Defaults to `readOnly`. */
  showDate?: boolean;
  showID?: boolean;
  readOnly?: boolean;
};

/**
 * The id and the timestamps that every stored resource has. Bind it to a form
 * with `fields={{ id: 'id', create_time: 'create_time', update_time:
 * 'update_time' }}`. The timestamps are only displayed. They stay in the form
 * values, so that they are submitted back as they were loaded.
 */
export const FormSectionGeneral = withFieldGroup({
  defaultValues: {} as GeneralValues,
  props: {} as FormSectionGeneralProps,
  render: function FormSectionGeneralRender({
    group,
    showDate: showDateProp,
    showID = true,
    readOnly = false,
  }) {
    const showDate = showDateProp ?? readOnly;
    const { t } = useTranslation();
    // A disabled fieldset shows the read-only state of every control inside.
    return (
      <FormSection legend={t('form.general.title')} disabled={readOnly}>
        {showID && (
          <group.AppField name="id">
            {(field) => <field.TextField label={t('form.info.id')} />}
          </group.AppField>
        )}
        {showID && showDate && <Separator className="my-6" />}
        {showDate && (
          <>
            <group.Subscribe selector={(s) => s.values.create_time}>
              {(createTime) => (
                <FormDisplayDate
                  date={createTime}
                  label={t('form.info.create_time')}
                />
              )}
            </group.Subscribe>
            <group.Subscribe selector={(s) => s.values.update_time}>
              {(updateTime) => (
                <FormDisplayDate
                  date={updateTime}
                  label={t('form.info.update_time')}
                />
              )}
            </group.Subscribe>
          </>
        )}
      </FormSection>
    );
  },
});
