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
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  LabeledField,
} from '@api7/ui-components';
import { isAxiosError } from 'axios';
import { useAtom, useSetAtom } from 'jotai';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { checkAdminKey } from '@/apis/admin-key';
import { PasswordInput } from '@/components/form/PasswordInput';
import { queryClient, router } from '@/config/global';
import type { APISIXRespErr } from '@/config/req';
import {
  adminKeyAtom,
  isAdminKeyRejectedAtom,
  isSettingsOpenAtom,
} from '@/stores/global';
import { isUnauthorizedError } from '@/utils/error';

/**
 * Loads the data of the page again with the new key. `refetchQueries` reaches
 * the failed queries that nothing observes, and `invalidate` runs the loaders
 * again and clears the error page of a route.
 */
const reloadData = async () => {
  await queryClient.invalidateQueries({ refetchType: 'none' });
  await queryClient.refetchQueries();
  await router.invalidate();
};

type SettingsFormProps = {
  /** No router is mounted yet, so there is nothing to load again. */
  firstRun: boolean;
  onClose: () => void;
};

/**
 * The key being typed is a draft: it is stored only when the Admin API
 * accepts it. Closing the dialog drops it.
 */
const SettingsForm = ({ firstRun, onClose }: SettingsFormProps) => {
  const { t } = useTranslation();
  const [adminKey, setAdminKey] = useAtom(adminKeyAtom);
  const [rejected, setRejected] = useAtom(isAdminKeyRejectedAtom);
  const [draft, setDraft] = useState(adminKey ?? '');
  const [failure, setFailure] = useState<string>();
  const [checking, setChecking] = useState(false);
  const pending = useRef<AbortController>(null);
  useEffect(() => () => pending.current?.abort(), []);

  const error = failure ?? (rejected ? t('settings.adminKeyRejected') : null);

  const confirm = async (event: FormEvent) => {
    event.preventDefault();
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    setChecking(true);
    try {
      await checkAdminKey(draft, controller.signal);
    } catch (err) {
      if (controller.signal.aborted) return;
      setChecking(false);
      if (isUnauthorizedError(err)) {
        setFailure(t('settings.adminKeyRejected'));
      } else if (isAxiosError<APISIXRespErr>(err)) {
        const data = err.response?.data;
        setFailure(data?.error_msg || data?.message || err.message);
      } else {
        setFailure(String(err));
      }
      return;
    }
    if (controller.signal.aborted) return;
    setRejected(false);
    setAdminKey(draft);
    if (firstRun) return;
    onClose();
    await reloadData();
  };

  return (
    <form className="contents" onSubmit={confirm} noValidate>
      <DialogBody>
        <LabeledField
          label={t('settings.adminKey')}
          description={t('settings.adminKeyHint')}
          invalid={!!error}
          errors={error ? [error] : undefined}
        >
          <PasswordInput
            label={t('settings.adminKey')}
            value={draft}
            autoFocus
            onValueChange={(value) => {
              setDraft(value);
              setFailure(undefined);
              setRejected(false);
            }}
          />
        </LabeledField>
      </DialogBody>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          {t(firstRun ? 'form.btn.skip' : 'form.btn.cancel')}
        </Button>
        <Button type="submit" loading={checking}>
          {t('form.btn.confirm')}
        </Button>
      </DialogFooter>
    </form>
  );
};

/**
 * Open on demand, and on its own while no Admin Key was ever set. Skipping it
 * in that state stores an empty key, which serves an Admin API without key
 * authentication. A click outside does not close it, so that a draft is not
 * lost by accident. The footer and the Escape key do.
 */
export const SettingsModal = () => {
  const { t } = useTranslation();
  const [adminKey, setAdminKey] = useAtom(adminKeyAtom);
  const [isSettingsOpen, setIsSettingsOpen] = useAtom(isSettingsOpenAtom);
  const setRejected = useSetAtom(isAdminKeyRejectedAtom);
  const firstRun = adminKey === null;

  const close = () => {
    setIsSettingsOpen(false);
    setRejected(false);
    if (firstRun) setAdminKey('');
  };

  return (
    <Dialog
      open={firstRun || isSettingsOpen}
      onOpenChange={(open) => (open ? setIsSettingsOpen(true) : close())}
      disablePointerDismissal
    >
      <DialogContent size="md" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{t('settings.title')}</DialogTitle>
        </DialogHeader>
        <SettingsForm firstRun={firstRun} onClose={close} />
      </DialogContent>
    </Dialog>
  );
};
