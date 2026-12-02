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
import { globalRulePom as pom } from '@e2e/pom/global_rules';
import { test } from '@e2e/utils/test';
import { uiGetMonacoEditor } from '@e2e/utils/ui';
import { expect, type Locator, type Page } from '@playwright/test';

const openPicker = async (page: Page) => {
  await pom.toIndex(page);
  await pom.getAddPluginBtn(page).click();
  const picker = page.getByRole('dialog', { name: 'Select Plugins' });
  await picker.getByPlaceholder('Search').fill('limit-count');
  return picker;
};

const openEditor = async (page: Page) => {
  const picker = await openPicker(page);
  await picker
    .getByTestId('plugin-limit-count')
    .getByRole('button', { name: 'Add' })
    .click();
  const drawer = page.getByRole('dialog', { name: 'Add Plugin' });
  await uiGetMonacoEditor(page, drawer);
  return drawer;
};

const dragRight = async (page: Page, from: Locator) => {
  const box = (await from.boundingBox())!;
  const x = box.x + 40;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 600, y, { steps: 12 });
  await page.mouse.up();
};

test('the plugin picker shows cards with icon and description', async ({
  page,
}) => {
  const picker = await openPicker(page);
  const card = picker.getByTestId('plugin-limit-count');
  await expect(card).toContainText('limit the rate of requests');
  await expect(card.locator('[data-slot="plugin-icon"]')).toBeVisible();
  const add = card.getByRole('button', { name: 'Add' });
  expect((await add.boundingBox())!.height).toBeGreaterThanOrEqual(32);
});

test('dragging in the editor selects text and keeps the drawer', async ({
  page,
}) => {
  const drawer = await openEditor(page);
  await dragRight(page, drawer.locator('.monaco-editor').first());
  // A drawer that is swiped away leaves after its transition. Nothing signals
  // that it stays, so only the time of the transition can be waited for.
  // eslint-disable-next-line playwright/no-wait-for-timeout
  await page.waitForTimeout(600);
  await expect(drawer).toBeVisible();
});

test('the editor fills the height of the drawer', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  const drawer = await openEditor(page);
  const editor = drawer.locator('.editor-wrapper');
  await expect
    .poll(async () => (await editor.boundingBox())!.height)
    .toBeGreaterThan(700);
  const save = drawer.getByRole('button', { name: 'Add', exact: true });
  const button = (await save.boundingBox())!;
  expect(button.height).toBeGreaterThanOrEqual(32);
  expect(button.y + button.height).toBeLessThanOrEqual(1000);
});

test('the editor formats its JSON', async ({ page }) => {
  const drawer = await openEditor(page);
  await page.evaluate(() =>
    window.__monacoEditor__.getModel()?.setValue('{"count":1,"time_window":60}')
  );
  await drawer.getByRole('button', { name: 'Format' }).click();
  // the editor ends its lines as the platform of the browser does
  await expect
    .poll(() => page.evaluate(() => window.__monacoEditor__.getValue()))
    .toMatch(/^\{\r?\n\s+"count": 1,\r?\n\s+"time_window": 60\r?\n\}$/);
});
