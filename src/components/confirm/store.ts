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
import type { ReactNode } from 'react';

export type ConfirmOptions = {
  title: ReactNode;
  description?: ReactNode;
  confirmLabel: string;
  cancelLabel: string;
  /** Style the confirm button as a destructive action. */
  destructive?: boolean;
};

export type Pending = ConfirmOptions & { resolve: (confirmed: boolean) => void };

let pending: Pending | null = null;
const listeners = new Set<() => void>();

export const setPending = (next: Pending | null) => {
  pending = next;
  listeners.forEach((l) => l());
};
export const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const getPending = () => pending;

/**
 * Ask the user to confirm an action. Resolves true on confirm, false on
 * cancel, Escape or an outside click. Needs `<ConfirmHost />` mounted once.
 * A second call while one is open dismisses the first as cancelled.
 */
export const confirm = (options: ConfirmOptions) =>
  new Promise<boolean>((resolve) => {
    pending?.resolve(false);
    setPending({ ...options, resolve });
  });

