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
import { Alert, AlertDescription, Button, Checkbox } from '@api7/ui-components';
import { useContext } from 'react';
import { useTranslation } from 'react-i18next';

import { type Selection, SelectionContext } from './useBulkSelection';

export function SelectionProvider<T>(props: {
  value: Selection<T>;
  children: React.ReactNode;
}) {
  return (
    <SelectionContext value={props.value as unknown as Selection<never>}>
      {props.children}
    </SelectionContext>
  );
}

// the box of the library is inline, which puts it on the baseline of the text
const CellBox = ({ children }: { children: React.ReactNode }) => (
  <div className="flex items-center">{children}</div>
);

export const SelectAll = () => {
  const { t } = useTranslation();
  const selection = useContext(SelectionContext)!;
  const some = selection.selected.length > 0;
  const all = some && selection.selected.length === selection.total;
  return (
    <CellBox>
      <Checkbox
        aria-label={t('list.bulk.selectAll')}
        checked={all}
        indeterminate={some && !all}
        disabled={!selection.total || selection.deleting}
        onCheckedChange={(on) => selection.toggleAll(on)}
      />
    </CellBox>
  );
};

export const SelectOne = ({ row }: { row: unknown }) => {
  const { t } = useTranslation();
  const selection = useContext(SelectionContext)!;
  const { name, api } = selection.targetOf!(row as never);
  return (
    <CellBox>
      <Checkbox
        aria-label={t('list.bulk.select', { name })}
        checked={selection.picked.has(api)}
        disabled={selection.deleting}
        onCheckedChange={(on) => selection.toggle(api, on)}
      />
    </CellBox>
  );
};

/** How many rows are selected, and the control that deletes them. */
export function BulkBar<T>({ selection }: { selection: Selection<T> }) {
  const { t } = useTranslation();
  if (!selection.selected.length) return null;
  return (
    <div className="flex items-center gap-3 text-sm">
      <span role="status">
        {t('list.bulk.selected', { total: selection.selected.length })}
      </span>
      <Button
        variant="destructive"
        loading={selection.deleting}
        onClick={() => void selection.remove()}
      >
        {t('list.bulk.delete')}
      </Button>
    </div>
  );
}

/** What a bulk deletion could not delete, and why. */
export function BulkFailures<T>({ selection }: { selection: Selection<T> }) {
  const { t } = useTranslation();
  const { result } = selection;
  if (!result) return null;
  return (
    <Alert variant="destructive" className="mb-3">
      <AlertDescription className="flex flex-col items-start gap-1">
        <span>
          {t('list.bulk.failed', {
            total: result.failed.length,
            done: result.deleted.length,
          })}
        </span>
        <ul className="m-0 list-disc pl-5 break-all">
          {result.failed.map((item, index) => (
            <li key={index}>
              <strong>{item.name}</strong>: {item.reason}
            </li>
          ))}
        </ul>
        <Button variant="link" size="sm" onClick={selection.dismiss}>
          {t('list.bulk.dismiss')}
        </Button>
      </AlertDescription>
    </Alert>
  );
}
