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
import { atom } from 'jotai';
import { atomWithStorage } from 'jotai/utils';

/**
 * The Admin Key, kept in local storage. `null` means that none was ever set,
 * which differs from an empty key: an Admin API without key authentication is
 * used with an empty one.
 */
export const adminKeyAtom = atomWithStorage<string | null>(
  'settings:adminKey',
  null,
  undefined,
  {
    getOnInit: true,
  }
);

// Settings modal visibility state
export const isSettingsOpenAtom = atom<boolean>(false);

// Set when the Admin API answered 401, so that the settings dialog can say why it opened
export const isAdminKeyRejectedAtom = atom<boolean>(false);
