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
import { RadioGroup, RadioGroupItem } from '@api7/ui-components';
import { type ReactNode, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { withFieldGroup } from '@/components/form';

import type { UpstreamFormValues } from './FormPartUpstream/schema';
import { FormSection } from './FormSection';

type SourceValues = Pick<
  UpstreamFormValues,
  'nodes' | 'service_name' | 'discovery_type' | 'discovery_args'
>;

type Source = 'reference' | 'nodes' | 'discovery';

export const SourceRadio = <T extends Source>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: readonly T[];
  onChange: (value: T) => void;
}) => {
  const { t } = useTranslation();
  const title = t('form.upstreams.source.title');
  return (
    <RadioGroup
      aria-label={title}
      value={value}
      onValueChange={(next) => onChange(next as T)}
      className="flex-row flex-wrap gap-x-6 gap-y-2"
    >
      {options.map((option) => {
        // i18next cannot type a key that is built from a generic parameter.
        const source: Source = option;
        return (
          <label key={option} className="flex items-center gap-2 text-sm">
            <RadioGroupItem value={option} />
            {t(`form.upstreams.source.${source}`)}
          </label>
        );
      })}
    </RadioGroup>
  );
};

/**
 * Where an upstream finds its servers: listed nodes or service discovery.
 * Only the chosen one stays in the values. The other is kept aside and comes
 * back when it is chosen again.
 */
export const UpstreamSource = withFieldGroup({
  defaultValues: {} as SourceValues,
  props: {} as {
    nodes: ReactNode;
    discovery: ReactNode;
  },
  render: function UpstreamSourceRender({ group, nodes, discovery }) {
    const { t } = useTranslation();
    const [source, setSource] = useState<'nodes' | 'discovery'>(() => {
      const v = group.state.values;
      return v.service_name || v.discovery_type ? 'discovery' : 'nodes';
    });
    const aside = useRef<SourceValues>({});
    const change = (next: 'nodes' | 'discovery') => {
      const v = group.state.values;
      if (next === 'discovery') {
        aside.current.nodes = v.nodes;
        group.setFieldValue('nodes', undefined);
        group.setFieldValue('service_name', aside.current.service_name);
        group.setFieldValue('discovery_type', aside.current.discovery_type);
        group.setFieldValue('discovery_args', aside.current.discovery_args);
      } else {
        aside.current.service_name = v.service_name;
        aside.current.discovery_type = v.discovery_type;
        aside.current.discovery_args = v.discovery_args;
        group.setFieldValue('service_name', undefined);
        group.setFieldValue('discovery_type', undefined);
        group.setFieldValue('discovery_args', undefined);
        group.setFieldValue('nodes', aside.current.nodes);
      }
      setSource(next);
    };
    return (
      <FormSection legend={t('form.upstreams.findUpstreamFrom')}>
        <SourceRadio
          value={source}
          options={['nodes', 'discovery']}
          onChange={change}
        />
        {source === 'nodes' ? nodes : discovery}
      </FormSection>
    );
  },
});
