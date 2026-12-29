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
import { Button, Input } from '@api7/ui-components';
import { useFieldContext } from '@api7/ui-components/form';
import { Plus, Trash2 } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useOptional } from '@/components/form/form-cards';
import {
  type LabelRow,
  labelRowErrors,
  labelsFromRows,
  rowsFromLabels,
} from '@/components/form/label-rows';
import type { APISIXType } from '@/types/schema/apisix';

const same = (a: unknown, b: unknown) =>
  JSON.stringify(a ?? {}) === JSON.stringify(b ?? {});

/** Labels as rows of a key and a value, with a button that adds a row. */
export const LabelsField = () => {
  const field = useFieldContext<APISIXType['Labels'] | undefined>();
  const { t } = useTranslation();
  const optional = useOptional();
  const titleId = useId();
  const [rows, setRows] = useState(() => rowsFromLabels(field.state.value));
  // A value that did not come from the rows, such as a reloaded one, replaces
  // them.
  if (!same(field.state.value, labelsFromRows(rows))) {
    setRows(rowsFromLabels(field.state.value));
  }
  const errors = labelRowErrors(rows);
  const change = (next: LabelRow[]) => {
    setRows(next);
    field.handleChange(next.length ? labelsFromRows(next) : undefined);
  };
  const set = (index: number, patch: Partial<LabelRow>) =>
    change(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  return (
    <div role="group" aria-labelledby={titleId} className="flex flex-col gap-2">
      <span className="flex items-center gap-2 text-sm font-medium">
        <span id={titleId}>{t('form.basic.labels.title')}</span>
        <span className="font-normal text-muted-foreground">
          {optional.optionalLabel}
        </span>
      </span>
      {rows.map((row, index) => {
        const n = index + 1;
        const error = errors[index];
        return (
          <div key={index} className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <Input
                aria-label={t('form.basic.labels.keyOf', { n })}
                placeholder={t('form.basic.labels.key')}
                value={row.key}
                onValueChange={(key) => set(index, { key })}
                onBlur={field.handleBlur}
              />
              <span aria-hidden="true">:</span>
              <Input
                aria-label={t('form.basic.labels.valueOf', { n })}
                placeholder={t('form.basic.labels.value')}
                value={row.value}
                onValueChange={(value) => set(index, { value })}
                onBlur={field.handleBlur}
              />
              <Button
                variant="ghost"
                size="icon"
                aria-label={t('form.basic.labels.removeRow', { n })}
                onClick={() => change(rows.filter((_, i) => i !== index))}
              >
                <Trash2 aria-hidden="true" />
              </Button>
            </div>
            {error && (
              <p role="alert" className="m-0 text-sm text-destructive-text">
                {t(`form.basic.labels.${error}`)}
              </p>
            )}
          </div>
        );
      })}
      <Button
        variant="outline"
        className="self-start"
        onClick={() => change([...rows, { key: '', value: '' }])}
      >
        <Plus aria-hidden="true" />
        {t('form.basic.labels.add')}
      </Button>
    </div>
  );
};
