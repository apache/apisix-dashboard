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
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import { confirmDiscardChanges } from '@/hooks/confirmDiscardChanges';
import {
  type GuardedForm,
  hasUnsavedValues,
} from '@/hooks/useUnsavedChangesGuard';

/**
 * Guard the Cancel handler of an edit mode, so that a misclick cannot throw
 * away in-flight changes. The confirmation is only asked when there are
 * changes to throw away. Discarding resets the form to its default values.
 */
export const useEditCancelGuard = (
  form: GuardedForm & { reset: () => void },
  onCancel: () => void
) => {
  const { t } = useTranslation();
  return useCallback(async () => {
    if (!hasUnsavedValues(form) || (await confirmDiscardChanges(t))) {
      form.reset();
      onCancel();
    }
  }, [form, onCancel, t]);
};
