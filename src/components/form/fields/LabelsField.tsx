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

import {
  labelsToTags,
  parseLabelTag,
  tagsToLabels,
} from '@/components/form/labels-conversion';
import type { APISIXType } from '@/types/schema/apisix';

export type LabelsFieldProps = Omit<FormItemProps, 'layout'>;

/**
 * Labels as `key:value` tags. A tag is added on Enter, comma or blur, and a
 * text that is not a valid `key:value` pair is refused with an error under
 * the input. Tags that are already stored keep their stored key and value.
 */
export const LabelsField = (props: LabelsFieldProps) => {
  const field = useFieldContext<APISIXType['Labels'] | undefined>();
  const { t } = useTranslation();
  const [draft, setDraft] = useState('');
  const [formatError, setFormatError] = useState(false);
  const errorId = useId();
  const tags = labelsToTags(field.state.value);

  const apply = (next: string[]) => {
    const labels = tagsToLabels(next, field.state.value);
    if (labels) field.handleChange(labels);
    return Boolean(labels);
  };

  /**
   * Adds every valid piece as a tag and returns the pieces that are not a
   * valid `key:value` pair, so that the caller can leave them in the input.
   */
  const addPieces = (pieces: string[]) => {
    let next = tags;
    const rejected: string[] = [];
    for (const piece of pieces) {
      const text = piece.trim();
      if (!text) continue;
      if (!parseLabelTag(text)) rejected.push(text);
      else if (!next.includes(text)) next = [...next, text];
    }
    if (next !== tags) apply(next);
    return rejected;
  };

  const commit = (text: string) => {
    const rejected = addPieces(text.split(','));
    setDraft(rejected.join(','));
    setFormatError(rejected.length > 0);
  };

  const remove = (tag: string) => {
    apply(tags.filter((v) => v !== tag));
  };

  return (
    <FormItem label={t('form.basic.labels.title')} {...props}>
      <div className="flex flex-col gap-2">
        <Input
          name={field.name}
          value={draft}
          placeholder={t('form.basic.labels.placeholder')}
          aria-invalid={formatError || undefined}
          aria-describedby={formatError ? errorId : undefined}
          onValueChange={(v) => {
            if (v.includes(',')) {
              // Everything before the last comma is complete. The text after
              // it is still being typed.
              const parts = v.split(',');
              const last = parts.pop() ?? '';
              const rejected = addPieces(parts);
              setDraft([...rejected, ...(last ? [last] : [])].join(','));
              setFormatError(rejected.length > 0);
              return;
            }
            setDraft(v);
            setFormatError(Boolean(v.trim()) && !parseLabelTag(v.trim()));
          }}
          onBlur={() => {
            commit(draft);
            field.handleBlur();
          }}
          onKeyDown={(e) => {
            // Enter that confirms an IME composition must not add a tag.
            if (e.nativeEvent.isComposing) return;
            if (e.key === 'Enter') {
              e.preventDefault();
              commit(draft);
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
                    aria-label={t('form.tagsInput.remove', { tag })}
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
        {formatError && (
          <p
            id={errorId}
            role="alert"
            className="m-0 text-sm text-destructive-text"
          >
            {t('form.basic.labels.errorFormat')}
          </p>
        )}
      </div>
    </FormItem>
  );
};
