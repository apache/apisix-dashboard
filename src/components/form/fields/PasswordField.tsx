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
import { Button, Input, InputGroup } from '@api7/ui-components';
import {
  FormItem,
  type TextFieldProps,
  useFieldContext,
} from '@api7/ui-components/form';
import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

/**
 * A text field for secrets. The value is masked until the toggle button next
 * to it is pressed.
 */
export const PasswordField = ({
  label,
  description,
  labelTooltip,
  optional,
  optionalLabel,
  moreInfoLabel,
  className,
  ...inputProps
}: TextFieldProps) => {
  const field = useFieldContext<string | undefined>();
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  // Name the field in the button label, so that a screen reader user can tell
  // the toggles of several secrets apart.
  const toggleLabel =
    typeof label === 'string'
      ? t(visible ? 'form.password.hideFor' : 'form.password.showFor', { label })
      : t(visible ? 'form.password.hide' : 'form.password.show');

  return (
    <FormItem
      label={label}
      description={description}
      labelTooltip={labelTooltip}
      optional={optional}
      optionalLabel={optionalLabel}
      moreInfoLabel={moreInfoLabel}
      className={className}
    >
      <InputGroup>
        <Input
          {...inputProps}
          type={visible ? 'text' : 'password'}
          name={field.name}
          value={field.state.value ?? ''}
          onValueChange={(value) => field.handleChange(value)}
          onBlur={field.handleBlur}
        />
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={toggleLabel}
          aria-pressed={visible}
          onClick={() => setVisible((v) => !v)}
        >
          {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
        </Button>
      </InputGroup>
    </FormItem>
  );
};
