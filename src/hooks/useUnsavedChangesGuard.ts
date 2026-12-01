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
import { useBlocker } from '@tanstack/react-router';
import { useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { confirmDiscardChanges } from '@/hooks/confirmDiscardChanges';
import { isFormDirty } from '@/utils/form-dirty';

/** The part of a TanStack Form API the guards read. */
export type GuardedForm = {
  readonly options: { readonly defaultValues?: unknown };
  readonly state: { readonly values: unknown };
};

/**
 * True when the values differ from the default values in a way that matters.
 * Empty strings, empty lists and unset values count as the same, so typing
 * into an optional field and clearing it again is not an unsaved change.
 */
export const hasUnsavedValues = (form: GuardedForm) =>
  isFormDirty(form.options.defaultValues, form.state.values);

type UseUnsavedChangesGuardOptions = {
  /** Skip the guard entirely, for example on a detail page in read-only mode. */
  disabled?: boolean;
};

/**
 * Block router navigations and tab close while the form holds unsaved work.
 *
 * A form holds unsaved work when its values differ from its default values
 * (see `hasUnsavedValues`). Detail pages must pass the loaded data as default values, and call
 * `form.reset(saved)` after a save, so that the saved data becomes the new
 * reference.
 *
 * The returned `bypass()` must be called before a navigation the form itself
 * initiates after a successful submit. At that point the values still differ
 * from the defaults, so the guard would otherwise block the page's own
 * success redirect.
 */
export const useUnsavedChangesGuard = (
  form: GuardedForm,
  options: UseUnsavedChangesGuardOptions = {}
) => {
  const { t } = useTranslation();
  const bypassRef = useRef(false);

  const hasUnsavedChanges = useCallback(
    () => !bypassRef.current && hasUnsavedValues(form),
    [form]
  );

  // A stable identity keeps useBlocker from re-subscribing on every render.
  const shouldBlockFn = useCallback(async () => {
    if (!hasUnsavedChanges()) return false;
    return !(await confirmDiscardChanges(t));
  }, [hasUnsavedChanges, t]);

  useBlocker({
    disabled: options.disabled,
    enableBeforeUnload: hasUnsavedChanges,
    shouldBlockFn,
  });

  const bypass = useCallback(() => {
    bypassRef.current = true;
  }, []);

  return { bypass };
};
