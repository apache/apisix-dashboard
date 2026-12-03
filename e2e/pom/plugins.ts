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
// How plugins are added to and changed on the form of a resource.

import type { Locator, Page } from '@playwright/test';

export const pluginsPom = {
  getSection: (page: Page) => page.getByRole('group', { name: 'Plugins' }),
  getSelectBtn: (page: Page) =>
    page.getByRole('button', { name: 'Select Plugins' }),
  getSelectDialog: (page: Page) =>
    page.getByRole('dialog', { name: 'Select Plugins', exact: true }),
  getAddDialog: (page: Page) =>
    page.getByRole('dialog', { name: 'Add Plugin', exact: true }),
  getEditDialog: (page: Page) =>
    page.getByRole('dialog', { name: 'Edit Plugin', exact: true }),
  /** Chooses a plugin of the picker, which opens its editor. */
  pick: (picker: Locator, plugin: string) =>
    picker
      .getByTestId(`plugin-${plugin}`)
      .getByRole('button', { name: 'Add' })
      .click(),
  confirmAdd: (editor: Locator) =>
    editor.getByRole('button', { name: 'Add' }).click(),
  confirmSave: (editor: Locator) =>
    editor.getByRole('button', { name: 'Save' }).click(),
};
