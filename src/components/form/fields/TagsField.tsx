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
import { Badge, Input } from '@api7/ui-components';
import {
  FormItem,
  type FormItemProps,
  useFieldContext,
} from '@api7/ui-components/form';
import { X } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';

export type TagsFieldProps = Omit<FormItemProps, 'layout'> & {
  placeholder?: string;
  /**
   * The type of the stored values. With `number` only whole numbers are
   * accepted, and anything else is refused with an error under the input.
   */
  valueType?: 'string' | 'number';
};

/**
 * A free text multi value field. Text typed into the input becomes a tag on
 * Enter or blur. Backspace on an empty input removes the last tag. The value
 * is a list of unique, trimmed strings, or of whole numbers with
 * `valueType="number"`. A comma is part of the text, it does not split a tag,
 * because values such as HTTP header lines contain commas.
 */
export const TagsField = ({
  placeholder,
  valueType = 'string',
  ...itemProps
}: TagsFieldProps) => {
  const field = useFieldContext<(string | number)[] | undefined>();
  const { t } = useTranslation();
  const [draft, setDraft] = useState('');
  const [invalid, setInvalid] = useState(false);
  const errorId = useId();
  const isNumber = valueType === 'number';
  // Values from the server may be of another type or may repeat, so keep the
  // first of each value of the expected type.
  const tags = [
    ...new Set(
      (Array.isArray(field.state.value) ? field.state.value : []).filter(
        (v): v is string | number =>
          typeof v === (isNumber ? 'number' : 'string')
      )
    ),
  ];

  const commit = () => {
    const text = draft.trim();
    if (!text) {
      setDraft('');
      setInvalid(false);
      return;
    }
    // Plain digits only, Number() would also take `0x10` and `1e3`.
    const next = isNumber ? Number(text) : text;
    if (isNumber && !/^-?\d+$/.test(text)) {
      // Keep the text, so that the user can fix it.
      setInvalid(true);
      return;
    }
    setDraft('');
    setInvalid(false);
    if (!tags.includes(next)) field.handleChange([...tags, next]);
  };
  const remove = (tag: string | number) =>
    field.handleChange(tags.filter((v) => v !== tag));

  return (
    <FormItem {...itemProps}>
      <div className="flex flex-col gap-2">
        <Input
          name={field.name}
          value={draft}
          placeholder={placeholder ?? t('form.tagsInput.placeholder')}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? errorId : undefined}
          onValueChange={(v) => {
            setDraft(v);
            setInvalid(false);
          }}
          onBlur={() => {
            commit();
            field.handleBlur();
          }}
          onKeyDown={(e) => {
            // Enter that confirms an IME composition must not add a tag.
            if (e.nativeEvent.isComposing) return;
            if (e.key === 'Enter') {
              e.preventDefault();
              commit();
            } else if (e.key === 'Backspace' && !draft && tags.length > 0) {
              remove(tags[tags.length - 1]);
            }
          }}
        />
        {tags.length > 0 && (
          <ul className="flex flex-wrap gap-1">
            {tags.map((tag) => (
              <li key={tag}>
                <Badge className="gap-1">
                  {tag}
                  <button
                    type="button"
                    aria-label={t('form.tagsInput.remove', { tag: String(tag) })}
                    className="inline-flex cursor-pointer"
                    onClick={() => remove(tag)}
                  >
                    <X className="size-3" aria-hidden="true" />
                  </button>
                </Badge>
              </li>
            ))}
          </ul>
        )}
        {invalid && (
          <p
            id={errorId}
            role="alert"
            className="m-0 text-sm text-destructive-text"
          >
            {t('form.tagsInput.errorNumber')}
          </p>
        )}
      </div>
    </FormItem>
  );
};
