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
import {
  FormItem,
  type FormItemProps,
  useFieldContext,
} from '@api7/ui-components/form';

import { JsonEditor, type JsonEditorProps } from '@/components/form/JsonEditor';

export type JsonEditorFieldProps = Omit<FormItemProps, 'layout'> &
  Pick<JsonEditorProps, 'readOnly' | 'schema' | 'loading' | 'height'>;

/**
 * A Monaco editor for a value that is JSON text. The value stays the text,
 * and the schema of the form decides whether it is valid, so an invalid text
 * shows the error of the field and blocks the submit.
 */
export const JsonEditorField = ({
  readOnly,
  schema,
  loading,
  height = 200,
  ...itemProps
}: JsonEditorFieldProps) => {
  const field = useFieldContext<string | undefined>();
  return (
    <FormItem {...itemProps}>
      <JsonEditor
        value={field.state.value ?? ''}
        onChange={(v) => field.handleChange(v)}
        readOnly={readOnly}
        schema={schema}
        loading={loading}
        height={height}
      />
    </FormItem>
  );
};
