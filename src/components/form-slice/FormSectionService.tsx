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

type ServiceValues = { service_id?: string | number };

/**
 * The service that a route or a stream route belongs to. Bind it with
 * `fields={{ service_id: 'service_id' }}`. `readOnly` keeps the id fixed.
 */
export const FormSectionService = withFieldGroup({
  defaultValues: {} as ServiceValues,
  props: {} as { readOnly?: boolean },
  render: function FormSectionServiceRender({ group, readOnly = false }) {
    const { t } = useTranslation();
    return (
      <FormSection legend={t('form.routes.service')} disabled={readOnly}>
        <group.AppField name="service_id">
          {(f) => (
            <f.ResourceRefField
              resource="services"
              label={t('form.upstreams.serviceId')}
            />
          )}
        </group.AppField>
      </FormSection>
    );
  },
});
