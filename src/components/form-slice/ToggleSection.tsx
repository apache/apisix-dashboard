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
import { Switch } from '@api7/ui-components';
import { type ReactNode, useRef, useState } from 'react';

import { FormSection } from './FormSection';

type ToggleSectionProps<T> = {
  title: string;
  description?: string;
  /** Whether the values hold anything of this section. */
  filled: boolean;
  /** Takes the values of the section out of the form and gives them back. */
  take: () => T;
  /** Puts back what `take` gave. */
  restore: (taken: T) => void;
  /** Whether a section that holds nothing starts switched on. */
  defaultOn?: boolean;
  disabled?: boolean;
  children: ReactNode;
};

/**
 * A section for settings that exist only while it is switched on. Switching it
 * off takes the values out of the form, so that nothing of them is sent, and
 * switching it on again puts them back.
 */
export function ToggleSection<T>(props: ToggleSectionProps<T>) {
  const { title, description, filled, disabled, children } = props;
  const [chosen, setChosen] = useState(props.defaultOn ?? false);
  const taken = useRef<{ value: T }>(undefined);
  const on = chosen || filled;
  return (
    <FormSection
      legend={title}
      description={description}
      extra={
        <Switch
          aria-label={title}
          checked={on}
          disabled={disabled}
          onCheckedChange={(next) => {
            setChosen(next);
            if (!next) {
              taken.current = { value: props.take() };
              return;
            }
            if (taken.current) props.restore(taken.current.value);
            taken.current = undefined;
          }}
        />
      }
    >
      {on ? children : null}
    </FormSection>
  );
}
