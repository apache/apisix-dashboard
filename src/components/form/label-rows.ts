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
import type { APISIXType } from '@/types/schema/apisix';

export type LabelRow = { key: string; value: string };

export const rowsFromLabels = (value: unknown): LabelRow[] =>
  !value || typeof value !== 'object' || Array.isArray(value)
    ? []
    : Object.entries(value).map(([key, v]) => ({ key, value: String(v) }));

/** What is wrong with each row, `undefined` for one that is fine. */
export const labelRowErrors = (rows: LabelRow[]) => {
  const seen = new Set<string>();
  return rows.map(({ key, value }) => {
    if (!key || !value) return 'errorRequired' as const;
    if (seen.has(key)) return 'errorDuplicate' as const;
    seen.add(key);
    return undefined;
  });
};

/**
 * The labels of the rows. A form must not save while a row is wrong, and an
 * object cannot hold such a row, so one entry with an empty key and value
 * stands for it, which the schema of the labels refuses.
 */
export const labelsFromRows = (rows: LabelRow[]): APISIXType['Labels'] => {
  const errors = labelRowErrors(rows);
  const labels = Object.fromEntries(
    rows.filter((_, i) => !errors[i]).map((r) => [r.key, r.value])
  );
  return errors.some(Boolean) ? { ...labels, '': '' } : labels;
};
