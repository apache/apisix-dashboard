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
import { Button } from '@api7/ui-components';
import { type ErrorComponentProps, useRouter } from '@tanstack/react-router';
import { useSetAtom } from 'jotai';
import { useTranslation } from 'react-i18next';

import { useResetQueryError } from '@/hooks/useResetQueryError';
import { isSettingsOpenAtom } from '@/stores/global';
import { isUnauthorizedError } from '@/utils/error';

/**
 * The app's generic error state: the message plus a Retry that re-runs the
 * failed load. Shared so a route-level error component offers the same
 * affordance the root one does (#3418) — a detail route that handled its
 * own errors with TanStack's bare `ErrorComponent` would silently drop the
 * Retry button.
 */
export const PageError = (props: ErrorComponentProps) => {
  const { error } = props;
  const { t } = useTranslation();
  const router = useRouter();
  // detail pages throw from useSuspenseQuery during render; unless the
  // query error-reset boundary is reset, react-query re-throws the cached
  // error on remount and the Retry button would loop back here
  useResetQueryError(error);
  const openSettings = useSetAtom(isSettingsOpenAtom);
  const unauthorized = isUnauthorizedError(error);
  const message = error instanceof Error ? error.message : String(error);
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 p-8">
      <p className="m-0 text-lg font-bold">{t('error.title')}</p>
      <pre className="m-0 max-w-full overflow-auto whitespace-pre-wrap rounded-md bg-muted p-3 text-sm">
        {unauthorized ? t('settings.adminKeyRejected') : message}
      </pre>
      <div className="flex gap-2">
        {unauthorized && (
          <Button onClick={() => openSettings(true)}>
            {t('a11y.openSettings')}
          </Button>
        )}
        <Button
          variant={unauthorized ? 'outline' : 'primary'}
          onClick={() => router.invalidate()}
        >
          {t('error.retry')}
        </Button>
      </div>
    </div>
  );
};
