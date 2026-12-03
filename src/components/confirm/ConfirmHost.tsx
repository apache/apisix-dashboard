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
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@api7/ui-components';
import { useSyncExternalStore } from 'react';

import IconWarning from '~icons/tabler/alert-triangle';
import IconQuestion from '~icons/tabler/help-circle';

import { getPending, setPending, subscribe } from './store';

export const ConfirmHost = () => {
  const current = useSyncExternalStore(subscribe, getPending);

  const settle = (confirmed: boolean) => {
    if (!current) return;
    current.resolve(confirmed);
    setPending(null);
  };

  return (
    <Dialog
      open={current !== null}
      onOpenChange={(open) => {
        if (!open) settle(false);
      }}
    >
      {current && (
        <DialogContent size="sm" showCloseButton={false}>
          <DialogHeader>
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className={`flex size-9 shrink-0 items-center justify-center rounded-full ${
                  current.destructive
                    ? 'bg-destructive-subtle text-destructive-text'
                    : 'bg-secondary text-primary-text'
                }`}
              >
                {current.destructive ? (
                  <IconWarning className="size-5" />
                ) : (
                  <IconQuestion className="size-5" />
                )}
              </span>
              <div className="flex min-w-0 flex-col gap-1.5 pt-1.5">
                <DialogTitle className="text-base leading-6 font-semibold break-words">
                  {current.title}
                </DialogTitle>
                {current.description && (
                  <DialogDescription
                    render={<div />}
                    className="text-sm leading-6"
                  >
                    {current.description}
                  </DialogDescription>
                )}
              </div>
            </div>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => settle(false)}>
              {current.cancelLabel}
            </Button>
            <Button
              variant={current.destructive ? 'destructive' : 'primary'}
              onClick={() => settle(true)}
            >
              {current.confirmLabel}
            </Button>
          </DialogFooter>
        </DialogContent>
      )}
    </Dialog>
  );
};
