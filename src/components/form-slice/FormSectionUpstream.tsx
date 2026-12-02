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
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { withFieldGroup } from '@/components/form';
import { useFormCards } from '@/components/form/form-cards';
import { toRefId } from '@/components/form/ref-id';

import { FormOrDivider } from './FormOrDivider';
import { FormPartUpstream } from './FormPartUpstream';
import type { UpstreamFormValues } from './FormPartUpstream/schema';
import {
  isUntouchedInlineUpstream,
  withUpstreamDefaults,
} from './FormPartUpstream/util';
import { FormSection } from './FormSection';
import { ToggleSection } from './ToggleSection';
import { SourceRadio } from './UpstreamSource';

type UpstreamSectionValues = {
  upstream_id?: string | number;
  upstream?: UpstreamFormValues;
};

type Source = 'reference' | 'nodes' | 'discovery';

const emptyUpstream = () =>
  withUpstreamDefaults({
    __checksEnabled: false,
    __checksPassiveEnabled: false,
  }) as unknown as UpstreamFormValues;

const hasUpstream = (v: UpstreamSectionValues) =>
  !!toRefId(v.upstream_id) ||
  (!!v.upstream && !isUntouchedInlineUpstream(v.upstream));

const sourceOf = (v: UpstreamSectionValues): Source => {
  if (toRefId(v.upstream_id)) return 'reference';
  if (v.upstream?.service_name || v.upstream?.discovery_type) {
    return 'discovery';
  }
  return 'nodes';
};

/**
 * The upstream of a service, route or stream route: the id of a stored
 * upstream, or an upstream that is part of the resource. Bind it with
 * `fields={{ upstream_id: 'upstream_id', upstream: 'upstream' }}`. The card
 * layout keeps only the chosen source in the values. The other layout shows
 * both, and the id wins when both are filled, which the submit pipeline
 * decides with `produceRmUpstreamWhenHas`.
 */
export const FormSectionUpstream = withFieldGroup({
  defaultValues: {} as UpstreamSectionValues,
  props: {} as {
    readOnly?: boolean;
    /** Whether a resource without an upstream starts with the section on. */
    defaultOn?: boolean;
  },
  render: function FormSectionUpstreamRender({
    group,
    readOnly = false,
    defaultOn = true,
  }) {
    const { t } = useTranslation();
    const cards = useFormCards();
    const [source, setSource] = useState<Source>(() =>
      sourceOf(group.state.values)
    );
    const [aside] = useState(() => new Map<Source, UpstreamSectionValues>());

    const reference = (
      <group.AppField name="upstream_id">
        {(field) => (
          <field.ResourceRefField
            resource="upstreams"
            aria-label={t('form.upstreams.upstreamId')}
          />
        )}
      </group.AppField>
    );

    if (!cards) {
      return (
        <FormSection legend={t('form.upstreams.title')}>
          <FormSection
            legend={t('form.upstreams.upstreamId')}
            disabled={readOnly}
          >
            {reference}
          </FormSection>
          <FormOrDivider />
          <FormPartUpstream
            form={group}
            fields="upstream"
            readOnly={readOnly}
          />
        </FormSection>
      );
    }

    const values = (): UpstreamSectionValues => ({
      upstream_id: group.state.values.upstream_id,
      upstream: group.state.values.upstream,
    });
    const put = (v: UpstreamSectionValues) => {
      group.setFieldValue('upstream_id', v.upstream_id);
      group.setFieldValue('upstream', v.upstream ?? emptyUpstream());
    };
    const change = (next: Source) => {
      aside.set(source, values());
      put(aside.get(next) ?? {});
      setSource(next);
    };

    return (
      <group.Subscribe selector={(s) => hasUpstream(s.values)}>
        {(filled) => (
          <ToggleSection
            title={t('form.upstreams.title')}
            filled={filled}
            defaultOn={defaultOn}
            disabled={readOnly}
            take={() => {
              const taken = values();
              put({});
              return taken;
            }}
            restore={put}
          >
            <SourceRadio
              value={source}
              options={['reference', 'nodes', 'discovery']}
              onChange={change}
              disabled={readOnly}
            />
            {source === 'reference' ? (
              reference
            ) : (
              <FormPartUpstream
                // A source of its own, so that its fields are mounted anew.
                key={source}
                form={group}
                fields="upstream"
                readOnly={readOnly}
                source={source}
              />
            )}
          </ToggleSection>
        )}
      </group.Subscribe>
    );
  },
});
