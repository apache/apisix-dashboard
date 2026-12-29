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

import { getAPISIXConf } from '@e2e/utils/common';
import { test } from '@e2e/utils/test';
import { expect, type Page } from '@playwright/test';

// these tests enter the key in the settings dialog themselves
test.use({ injectAdminKey: false });

const locate = (page: Page) => {
  const dialog = page.getByRole('dialog', { name: 'Settings' });
  return {
    dialog,
    input: page.getByLabel('Admin Key', { exact: true }),
    confirm: dialog.getByRole('button', { name: 'Confirm' }),
    cancel: dialog.getByRole('button', { name: 'Cancel' }),
    skip: dialog.getByRole('button', { name: 'Skip' }),
    rejected: dialog.getByText('The Admin API rejected the Admin Key.'),
  };
};

const storedKey = (page: Page) =>
  page.evaluate(() => sessionStorage.getItem('settings:adminKey'));

const collectAdminRequests = (page: Page) => {
  const urls: string[] = [];
  page.on('request', (req) => {
    if (req.url().includes('/apisix/admin/')) urls.push(req.url());
  });
  return urls;
};

test(
  'asks for the admin key before any request is sent',
  { tag: '@auth' },
  async ({ page }) => {
    const requests = collectAdminRequests(page);
    await page.goto('./routes');
    const { dialog, input } = locate(page);

    await expect(dialog).toBeVisible();
    await expect(input).toBeFocused();
    // neither a click outside nor a close button gets rid of the dialog
    await page.mouse.click(5, 5);
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Close' })).toHaveCount(0);
    await input.pressSequentially('typed-key');
    expect(requests).toEqual([]);
    await expect(page.getByTestId('toast')).toHaveCount(0);
  }
);

test(
  'keeps the dialog open on a refused key and loads the page on an accepted one',
  { tag: '@auth' },
  async ({ page }) => {
    await page.goto('./routes');
    const { dialog, input, confirm, rejected } = locate(page);

    await input.fill('wrong-admin-key');
    await confirm.click();
    await expect(rejected).toBeVisible();
    await expect(dialog).toBeVisible();
    expect(await storedKey(page)).toBeNull();

    const { adminKey } = await getAPISIXConf();
    await input.fill(adminKey);
    await expect(rejected).toBeHidden();
    await input.press('Enter');

    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/\/routes/);
    await expect(page.getByRole('table')).toBeVisible();

    await test.step('the key survives a reload, but not the tab', async () => {
      await page.reload();
      await expect(page.getByRole('table')).toBeVisible();
      await expect(dialog).toBeHidden();
      expect(
        await page.evaluate(() => localStorage.getItem('settings:adminKey'))
      ).toBeNull();

      const otherTab = await page.context().newPage();
      await otherTab.goto(page.url());
      await expect(locate(otherTab).dialog).toBeVisible();
      await otherTab.close();
    });
  }
);

test(
  'skipping the first dialog proceeds with an empty key, and confirming a key clears the error page',
  { tag: '@auth' },
  async ({ page }) => {
    await page.goto('./routes');
    const { dialog, input, confirm, cancel, skip, rejected } = locate(page);

    await skip.click();
    expect(await storedKey(page)).toBe('""');
    // this Admin API requires a key, so the empty one is refused
    await expect(page.getByText('Something went wrong')).toBeVisible();
    await expect(rejected.first()).toBeVisible();

    await test.step('cancel drops the draft', async () => {
      await input.fill('draft-only');
      await cancel.click();
      await expect(dialog).toBeHidden();
      expect(await storedKey(page)).toBe('""');
    });

    await page
      .getByRole('main')
      .getByRole('button', { name: 'Open settings' })
      .click();
    await expect(input).toBeEmpty();
    const { adminKey } = await getAPISIXConf();
    await input.fill(adminKey);
    await confirm.click();

    await expect(dialog).toBeHidden();
    await expect(page.getByText('Something went wrong')).toBeHidden();
    await expect(page.getByRole('table')).toBeVisible();
  }
);

test('password input can toggle visibility', { tag: '@auth' }, async ({ page }) => {
  const { dialog, input } = locate(page);
  const testPassword = 'test-admin-key-12345';

  await expect(dialog).toBeVisible();
  await input.fill(testPassword);
  await expect(input).toHaveAttribute('type', 'password');

  await dialog.getByRole('button', { name: /show/i }).click();
  await expect(input).toHaveAttribute('type', 'text');
  await expect(input).toHaveValue(testPassword);

  await dialog.getByRole('button', { name: /hide/i }).click();
  await expect(input).toHaveAttribute('type', 'password');
  await expect(input).toHaveValue(testPassword);
});
