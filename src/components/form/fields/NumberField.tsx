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
import { NumberField } from '@api7/ui-components';
import {
  FormItem,
  type NumberFieldFieldProps,
  useFieldContext,
} from '@api7/ui-components/form';

/**
 * A number field whose empty state is `undefined`. The field of the library
 * reports `null` for an empty input, which the schemas of the resources
 * reject. Use `integer` for fields that only take whole numbers.
 */
export const OptionalNumberField = ({
  label,
  description,
  labelTooltip,
  optional,
  optionalLabel,
  moreInfoLabel,
  className,
  integer,
  ...numberFieldProps
}: NumberFieldFieldProps & { integer?: boolean }) => {
  const field = useFieldContext<number | undefined>();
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
      <NumberField
        {...numberFieldProps}
        // Digit grouping would show 8080 as 8,080.
        format={{
          useGrouping: false,
          ...(integer && { maximumFractionDigits: 0 }),
        }}
        name={field.name}
        value={field.state.value ?? null}
        onValueChange={(value) => field.handleChange(value ?? undefined)}
        onBlur={field.handleBlur}
      />
    </FormItem>
  );
};
