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
import { useSetAtom } from 'jotai';
import { useTranslation } from 'react-i18next';

import { isSettingsOpenAtom } from '@/stores/global';
import IconSettings from '~icons/tabler/settings';

export const SettingModalBtn = () => {
  const setIsSettingsOpen = useSetAtom(isSettingsOpenAtom);
  const { t } = useTranslation();

  return (
    <Button
      onClick={() => setIsSettingsOpen(true)}
      variant="secondary"
      size="icon"
      aria-label={t('a11y.openSettings')}
    >
      <IconSettings aria-hidden focusable="false" className="size-4.5" />
    </Button>
  );
};
