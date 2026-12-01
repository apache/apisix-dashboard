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
import { globalRulePom } from '@e2e/pom/global_rules';
import { test } from '@e2e/utils/test';
import { uiFillMonacoEditor, uiGetMonacoEditor } from '@e2e/utils/ui';
import { expect, type Page } from '@playwright/test';

const openAddPluginDrawer = async (page: Page) => {
  await page.getByRole('button', { name: 'Select Plugins' }).click();
  const dialog = page.getByRole('dialog', { name: 'Select Plugins' });
  await dialog.getByPlaceholder('Search').fill('response-rewrite');
  await dialog
    .getByTestId('plugin-response-rewrite')
    .getByRole('button', { name: 'Add' })
    .click();
  const pluginDialog = page.getByRole('dialog', { name: 'Add Plugin' });
  await expect(pluginDialog).toBeVisible();
  return pluginDialog;
};

test.describe('plugins of the global rule add page', () => {
  test.beforeEach(async ({ page }) => {
    await globalRulePom.toAdd(page);
    await globalRulePom.isAddPage(page);
  });

  test('an invalid plugin JSON is refused and the drawer stays open', async ({
    page,
  }) => {
    const pluginDialog = await openAddPluginDrawer(page);
    const editor = await uiGetMonacoEditor(page, pluginDialog);
    await uiFillMonacoEditor(page, editor, '{"body": ');

    await pluginDialog.getByRole('button', { name: 'Add' }).click();
    await expect(pluginDialog.getByTestId('plugin-config-error')).toHaveText(
      'JSON format is not valid'
    );
    await expect(pluginDialog).toBeVisible();

  });

  test('leaving after a plugin was added asks first', async ({ page }) => {
    const pluginDialog = await openAddPluginDrawer(page);
    const editor = await uiGetMonacoEditor(page, pluginDialog);
    await uiFillMonacoEditor(page, editor, '{"body": "test response"}');
    await pluginDialog.getByRole('button', { name: 'Add' }).click();
    await expect(pluginDialog).toBeHidden();
    await expect(page.getByTestId('plugin-response-rewrite')).toBeVisible();

    await page.getByRole('link', { name: 'Routes', exact: true }).click();
    const confirmDialog = page.getByRole('dialog', { name: 'Unsaved Changes' });
    await expect(confirmDialog).toBeVisible();
    await confirmDialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(confirmDialog).toBeHidden();
    await globalRulePom.isAddPage(page);

    await page.getByRole('link', { name: 'Routes', exact: true }).click();
    await page
      .getByRole('dialog', { name: 'Unsaved Changes' })
      .getByRole('button', { name: 'Discard Changes' })
      .click();
    await expect(page).toHaveURL(/\/ui\/routes/);
  });
});
