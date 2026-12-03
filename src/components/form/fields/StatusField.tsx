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
import {
  FormItem,
  type FormItemProps,
  useFieldContext,
} from '@api7/ui-components/form';

type StatusFieldProps = Omit<FormItemProps, 'layout' | 'children' | 'label'> & {
  label: string;
  disabled?: boolean;
};

/** The `status` of a route or an SSL as a switch. Without one it is enabled. */
export const StatusField = ({ disabled, ...itemProps }: StatusFieldProps) => {
  const field = useFieldContext<0 | 1 | undefined>();
  return (
    <FormItem {...itemProps}>
      <Switch
        aria-label={itemProps.label}
        checked={field.state.value !== 0}
        disabled={disabled}
        onCheckedChange={(on) => field.handleChange(on ? 1 : 0)}
        onBlur={field.handleBlur}
      />
    </FormItem>
  );
};
