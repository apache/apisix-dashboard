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
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
  LabeledField,
  Separator,
} from '@api7/ui-components';
import { useAtom } from 'jotai';
import { useTranslation } from 'react-i18next';

import { PasswordInput } from '@/components/form/PasswordInput';
import { queryClient } from '@/config/global';
import { useDebouncedCallback } from '@/hooks/useDebouncedCallback';
import { adminKeyAtom, isSettingsOpenAtom } from '@/stores/global';
import { sha } from '~build/git';

const REFRESH_DEBOUNCE_MS = 500;

const AdminKey = () => {
  const { t } = useTranslation();
  const [adminKey, setAdminKey] = useAtom(adminKeyAtom);

  // The atom must update per keystroke (controlled input, and the axios
  // interceptor reads it), but refreshing every mounted query per keystroke
  // hammered the Admin API: typing a 32 character key fired 32 full refetch
  // storms. Refresh once the user pauses.
  // - Invalidate with refetchType 'none' plus a single refetchQueries(): it
  //   marks everything stale and issues exactly one fetch per query (the old
  //   invalidate plus refetch pair double fetched active queries), while it
  //   still refetches observer-less error-state queries, which the recovery
  //   from a wrong key depends on.
  // - The pending refresh runs on unmount: pasting a key and closing the
  //   dialog at once unmounts this component, and the refresh must still
  //   fire.
  const refreshQueries = useDebouncedCallback(() => {
    queryClient.invalidateQueries({ refetchType: 'none' });
    queryClient.refetchQueries();
  }, REFRESH_DEBOUNCE_MS);

  return (
    <LabeledField label={t('settings.adminKey')}>
      <PasswordInput
        label={t('settings.adminKey')}
        value={adminKey}
        onValueChange={(value) => {
          setAdminKey(value);
          refreshQueries();
        }}
        required
      />
    </LabeledField>
  );
};

const UICommitSha = () => {
  const { t } = useTranslation();
  return (
    <LabeledField label={t('settings.ui-commit-sha')}>
      <p className="m-0 text-sm text-muted-foreground">{sha}</p>
    </LabeledField>
  );
};

export const SettingsModal = () => {
  const { t } = useTranslation();
  const [isSettingsOpen, setIsSettingsOpen] = useAtom(isSettingsOpenAtom);

  return (
    <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
      <DialogContent size="md">
        <DialogHeader>
          <DialogTitle>{t('settings.title')}</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <AdminKey />
          <Separator className="my-6" />
          <UICommitSha />
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
};
