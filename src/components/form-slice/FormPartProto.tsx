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

const fileTypes = '.proto,.pb';

/** Bind it to a form with `fields={{ content: 'content' }}`. */
export const FormPartProto = withFieldGroup({
  defaultValues: { content: '' },
  props: {} as { allowUpload?: boolean },
  render: function FormPartProtoRender({ group, allowUpload = true }) {
    const { t } = useTranslation();
    return (
      <FormSection legend={t('form.basic.title')}>
        <group.AppField name="content">
          {(field) => (
            <field.TextareaUploadField
              label={t('form.protos.content')}
              placeholder={t('form.protos.contentPlaceholder', { fileTypes })}
              rows={10}
              acceptFileTypes={fileTypes}
              allowUpload={allowUpload}
            />
          )}
        </group.AppField>
      </FormSection>
    );
  },
});
