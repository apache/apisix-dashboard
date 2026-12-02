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

import { FormOrDivider } from './FormOrDivider';
import { FormPartUpstream } from './FormPartUpstream';
import type { UpstreamFormValues } from './FormPartUpstream/schema';
import { FormSection } from './FormSection';

type UpstreamSectionValues = {
  upstream_id?: string | number;
  upstream?: UpstreamFormValues;
};

/**
 * The upstream of a service, route or stream route: the id of a stored
 * upstream, or an upstream that is part of the resource. Bind it with
 * `fields={{ upstream_id: 'upstream_id', upstream: 'upstream' }}`. The id
 * wins when both are filled, which the submit pipeline decides with
 * `produceRmUpstreamWhenHas`.
 */
export const FormSectionUpstream = withFieldGroup({
  defaultValues: {} as UpstreamSectionValues,
  props: {} as { readOnly?: boolean },
  render: function FormSectionUpstreamRender({ group, readOnly = false }) {
    const { t } = useTranslation();
    return (
      <FormSection legend={t('form.upstreams.title')}>
        <FormSection legend={t('form.upstreams.upstreamId')} disabled={readOnly}>
          <group.AppField name="upstream_id">
            {(field) => (
              <field.ResourceRefField
                resource="upstreams"
                aria-label={t('form.upstreams.upstreamId')}
              />
            )}
          </group.AppField>
        </FormSection>
        <FormOrDivider />
        <FormPartUpstream
          form={group}
          fields="upstream"
          readOnly={readOnly}
        />
      </FormSection>
    );
  },
});
