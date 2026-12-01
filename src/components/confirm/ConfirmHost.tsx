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
            <DialogTitle>{current.title}</DialogTitle>
            {current.description && (
              <DialogDescription>{current.description}</DialogDescription>
            )}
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
