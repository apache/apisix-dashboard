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

import { FormSection } from './FormSection';

// The id schema accepts a number and turns it into a string on submit.
type GeneralValues = {
  id?: string | number;
};

/**
 * The id that a new resource can be given. Bind it to a form with
 * `fields={{ id: 'id' }}`. A detail page does not use it: its header has the
 * id and the timestamps.
 */
export const FormSectionGeneral = withFieldGroup({
  defaultValues: {} as GeneralValues,
  render: function FormSectionGeneralRender({ group }) {
    const { t } = useTranslation();
    return (
      <FormSection legend={t('form.general.title')}>
        <group.AppField name="id">
          {(field) => <field.TextField label={t('form.info.id')} />}
        </group.AppField>
      </FormSection>
    );
  },
});
