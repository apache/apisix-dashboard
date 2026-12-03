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
import type { useTranslation } from 'react-i18next';

import { confirm } from '@/components/confirm/store';

type Translate = ReturnType<typeof useTranslation>['t'];

/**
 * Ask the user whether to throw away unsaved edits.
 *
 * Resolves true when they confirm. Cancel, Escape and outside-clicks
 * resolve false.
 */
export const confirmDiscardChanges = (t: Translate) =>
  confirm({
    title: t('info.unsaved.title'),
    description: t('info.unsaved.content'),
    confirmLabel: t('info.unsaved.confirm'),
    cancelLabel: t('form.btn.cancel'),
  });
