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
import { LabeledField, Textarea } from '@api7/ui-components';
import {
  type TextareaFieldProps,
  useFieldContext,
  useFieldState,
} from '@api7/ui-components/form';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

type JsonObject = Record<string, unknown>;

const isObject = (v: unknown): v is JsonObject =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

// An empty object or array shows as an empty text, as the field starts out
// empty.
const toText = (v: unknown) =>
  (isObject(v) && Object.keys(v).length > 0) ||
  (Array.isArray(v) && v.length > 0)
    ? JSON.stringify(v, null, 2)
    : '';

export type JsonObjectFieldProps = TextareaFieldProps & {
  /** Edits a JSON array instead of an object. An empty text is `[]` then. */
  array?: boolean;
};

/**
 * A JSON object edited as text, or a JSON array with `array`. A valid object becomes the value as soon as it
 * is typed, an empty text makes the value an empty object, and a text that is
 * not a JSON object stays in the box with an error. The text itself becomes
 * the value then, so that the schema of the form refuses a submit instead of
 * sending the last valid object without the text that the user sees. A value
 * that is set from outside, for example by a form reset, replaces the text.
 */
export const JsonObjectField = ({
  label,
  description,
  labelTooltip,
  optional,
  optionalLabel,
  moreInfoLabel,
  className,
  array = false,
  ...textareaProps
}: JsonObjectFieldProps) => {
  const field = useFieldContext<JsonObject | unknown[] | undefined>();
  const { t } = useTranslation();
  const state = useFieldState();
  const value = field.state.value;
  const [draft, setDraft] = useState(() => toText(value));
  const [invalid, setInvalid] = useState(false);
  // The value that this field wrote last, to tell its own changes from the
  // ones that come from outside.
  const written = useRef<unknown>(value);

  if (value !== written.current) {
    written.current = value;
    setDraft(toText(value));
    setInvalid(false);
  }

  const change = (text: string) => {
    setDraft(text);
    let next: JsonObject | unknown[] | undefined;
    if (!text.trim()) {
      next = array ? [] : {};
    } else {
      try {
        const parsed: unknown = JSON.parse(text);
        if (array ? Array.isArray(parsed) : isObject(parsed)) {
          next = parsed as JsonObject | unknown[];
        }
      } catch {
        // Handled below as an invalid text.
      }
    }
    setInvalid(next === undefined);
    // A string is not an object or array, which is what makes the schema refuse it.
    const nextValue = next ?? text;
    written.current = nextValue;
    field.handleChange(nextValue as JsonObject);
  };

  return (
    <LabeledField
      label={label}
      description={description}
      labelTooltip={labelTooltip}
      optional={optional}
      optionalLabel={optionalLabel}
      moreInfoLabel={moreInfoLabel}
      className={className}
      {...state}
      invalid={invalid || state.invalid}
      errors={invalid ? [t('form.json.parseError')] : state.errors}
    >
      <Textarea
        {...textareaProps}
        name={field.name}
        value={draft}
        aria-invalid={invalid || undefined}
        onValueChange={change}
        onBlur={field.handleBlur}
      />
    </LabeledField>
  );
};
