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
import { toast } from '@api7/ui-components';
import { createContext, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { confirm } from '@/components/confirm/store';
import { SKIP_INTERCEPTOR_HEADER } from '@/config/constant';
import { dropCachedQueries } from '@/config/query-client';
import { req } from '@/config/req';
import {
  type BulkDeleteResult,
  deleteEach,
  type DeleteTarget,
} from '@/utils/bulk-delete';

// the result tells these refusals, so each needs no notification of its own
const REPORTED = ['400', '403', '404', '409', '500', '502', '503'];

type Options<T> = {
  rows: readonly T[];
  target?: (row: T) => DeleteTarget;
  /** The page and the conditions. A selection does not outlive them. */
  scope: string;
  afterDelete: (removed: number) => Promise<unknown>;
};

const EMPTY: ReadonlySet<string> = new Set();

/**
 * The rows of the shown page that are selected, and their deletion. A row is
 * told apart by the address it is deleted at, which no two rows share.
 */
export function useBulkSelection<T>(options: Options<T>) {
  const { rows, target, scope, afterDelete } = options;
  const { t } = useTranslation();
  const [state, setState] = useState({
    scope,
    picked: EMPTY,
    result: null as BulkDeleteResult | null,
  });
  if (state.scope !== scope) {
    setState({ scope, picked: EMPTY, result: null });
  }
  const [deleting, setDeleting] = useState(false);
  const targets = target ? rows.map(target) : [];
  const selected = targets.filter((item) => state.picked.has(item.api));
  const pick = (picked: ReadonlySet<string>) =>
    setState((now) => ({ ...now, picked }));

  const remove = async () => {
    const ok = await confirm({
      title: t('list.bulk.title'),
      description: (
        <>
          <span>{t('list.bulk.description', { total: selected.length })}</span>
          <ul className="mt-2 mb-0 max-h-48 list-disc overflow-auto pl-5 break-all text-foreground">
            {selected.map((item) => (
              <li key={item.api}>{item.name}</li>
            ))}
          </ul>
        </>
      ),
      confirmLabel: t('form.btn.delete'),
      cancelLabel: t('form.btn.cancel'),
      destructive: true,
    });
    if (!ok) return;
    setDeleting(true);
    try {
      const result = await deleteEach(selected, (api) =>
        req.delete(api, { headers: { [SKIP_INTERCEPTOR_HEADER]: REPORTED } })
      );
      pick(EMPTY);
      setState((now) => ({
        ...now,
        result: result.failed.length ? result : null,
      }));
      if (result.deleted.length) {
        dropCachedQueries();
        await afterDelete(result.deleted.length);
        toast.success(
          t('list.bulk.done', { total: result.deleted.length })
        );
      }
    } finally {
      setDeleting(false);
    }
  };

  return {
    selectable: !!target,
    targetOf: target,
    selected,
    total: targets.length,
    picked: state.picked,
    deleting,
    result: state.result,
    toggle: (api: string, on: boolean) => {
      const next = new Set(state.picked);
      if (on) next.add(api);
      else next.delete(api);
      pick(next);
    },
    toggleAll: (on: boolean) =>
      pick(on ? new Set(targets.map((item) => item.api)) : EMPTY),
    dismiss: () => setState((now) => ({ ...now, result: null })),
    remove,
  };
}

export type Selection<T> = ReturnType<typeof useBulkSelection<T>>;

// The cells read the selection from here, so that the columns stay the same
// objects and no cell is mounted again when a box is ticked.
export const SelectionContext = createContext<Selection<never> | null>(null);
