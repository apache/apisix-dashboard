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
import { protosPom } from '@e2e/pom/protos';
import { secretsPom } from '@e2e/pom/secrets';
import { test } from '@e2e/utils/test';
import { expect, type Page } from '@playwright/test';

const cases = [
  {
    name: 'protos',
    open: async (page: Page) => {
      await protosPom.toAdd(page);
      await protosPom.isAddPage(page);
    },
    edit: (page: Page) => page.getByLabel('Content', { exact: true }).fill('syntax = "proto3";'),
  },
  {
    name: 'secrets',
    open: async (page: Page) => {
      await secretsPom.toIndex(page);
      await secretsPom.getAddSecretBtn(page).click();
      await secretsPom.isAddPage(page);
    },
    edit: (page: Page) =>
      page.getByLabel('URI').fill('http://vault.example.com:8200'),
  },
];

for (const { name, open, edit } of cases) {
  test.describe(`leaving the ${name} add page`, () => {
    test.beforeEach(async ({ page }) => {
      await open(page);
    });

    test('is not blocked while nothing was changed', async ({ page }) => {
      await page.getByRole('link', { name: 'Routes', exact: true }).click();
      await expect(page).toHaveURL(/\/ui\/routes/);
    });

    test('asks first once something was typed, and stays when declined', async ({
      page,
    }) => {
      await edit(page);
      await page.getByRole('link', { name: 'Routes', exact: true }).click();

      const confirmDialog = page.getByRole('dialog', {
        name: 'Unsaved Changes',
      });
      await expect(confirmDialog).toBeVisible();
      await confirmDialog.getByRole('button', { name: 'Cancel' }).click();

      await expect(confirmDialog).toBeHidden();
      await expect(page).toHaveURL(new RegExp(`/ui/${name}/add`));
    });

    test('leaves after the discard is confirmed', async ({ page }) => {
      await edit(page);
      await page.getByRole('link', { name: 'Routes', exact: true }).click();

      await page
        .getByRole('dialog', { name: 'Unsaved Changes' })
        .getByRole('button', { name: 'Discard Changes' })
        .click();
      await expect(page).toHaveURL(/\/ui\/routes/);
    });
  });
}
