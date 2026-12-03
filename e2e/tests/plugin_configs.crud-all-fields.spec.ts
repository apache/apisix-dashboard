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
import { pluginConfigsPom } from '@e2e/pom/plugin_configs';
import { pluginsPom } from '@e2e/pom/plugins';
import { randomId } from '@e2e/utils/common';
import { e2eReq } from '@e2e/utils/req';
import { test } from '@e2e/utils/test';
import { uiFillMonacoEditor, uiGetMonacoEditor, uiHasToastMsg } from '@e2e/utils/ui';
import { uiViewIdBtn } from '@e2e/utils/ui/detail';
import { uiCheckLabels,uiFillLabels } from '@e2e/utils/ui/labels';
import { expect } from '@playwright/test';

import { API_PLUGIN_CONFIGS } from '@/config/constant';
import type { APISIXType } from '@/types/schema/apisix';

// Helper function to delete all plugin configs
const deleteAllPluginConfigs = async (req: typeof e2eReq) => {
  const response = await req.get<unknown, APISIXType['RespPluginConfigList']>(
    API_PLUGIN_CONFIGS
  );
  const list = response.data.list || [];
  await Promise.all(
    list.map((item) => req.delete(`${API_PLUGIN_CONFIGS}/${item.value.id}`))
  );
};

const pluginConfigNameWithAllFields = randomId('test-plugin-config-full');
const description =
  'This is a test description for the plugin config with all fields';

test.beforeAll(async () => {
  await deleteAllPluginConfigs(e2eReq);
});

test('should CRUD plugin config with all fields', async ({ page }) => {
  test.slow();

  // Navigate to the plugin config list page
  await pluginConfigsPom.toIndex(page);
  await pluginConfigsPom.isIndexPage(page);

  // Click the add plugin config button
  await pluginConfigsPom.getAddPluginConfigBtn(page).click();
  await pluginConfigsPom.isAddPage(page);

  await test.step('fill in all fields', async () => {
    // Fill in basic fields
    await page
      .getByRole('textbox', { name: 'Name', exact: true })
      .first()
      .fill(pluginConfigNameWithAllFields);
    await page.getByLabel('Description').first().fill(description);
    await uiFillLabels(page, { 'env': 'production', 'version': 'v1.0' });


    // Add plugins
    const selectPluginsBtn = page.getByRole('button', {
      name: 'Select Plugins',
    });
    await selectPluginsBtn.click();

    // Add response-rewrite plugin
    const selectPluginsDialog = page.getByRole('dialog', {
      name: 'Select Plugins',
    });
    const searchInput = selectPluginsDialog.getByPlaceholder('Search');
    await searchInput.fill('response-rewrite');

    await pluginsPom.pick(selectPluginsDialog, 'response-rewrite');

    const addPluginDialog = pluginsPom.getAddDialog(page);
    const pluginEditor = await uiGetMonacoEditor(page, addPluginDialog);
    await uiFillMonacoEditor(
      page,
      pluginEditor,
      '{"body": "test response body", "headers": {"X-Custom-Header": "custom-value"}}'
    );
    // add plugin
    await pluginsPom.confirmAdd(addPluginDialog);
    await expect(addPluginDialog).toBeHidden();

    const pluginsSection = pluginsPom.getSection(page);
    const responseRewritePlugin = pluginsSection.getByTestId(
      'plugin-response-rewrite'
    );
    await responseRewritePlugin.getByRole('button', { name: 'Edit' }).click();

    // should show edit plugin dialog
    const editPluginDialog = pluginsPom.getEditDialog(page);

    await expect(
      editPluginDialog.getByText('test response body')
    ).toBeVisible();
    await expect(editPluginDialog.getByText('X-Custom-Header')).toBeVisible();
    // save edit plugin dialog
    await pluginsPom.confirmSave(editPluginDialog);
    await expect(editPluginDialog).toBeHidden();

    // Submit the form
    await pluginConfigsPom.submitAdd(page);
  });

  await test.step('auto navigate to plugin config detail page and verify all fields', async () => {
    // After creation, we should be redirected to the plugin configs detail page
    await pluginConfigsPom.isDetailPage(page);

    // Verify the plugin config details
    // Verify ID exists
    await expect(uiViewIdBtn(page)).toBeVisible();

    // Verify the plugin config name
    const name = page.getByRole('textbox', { name: 'Name', exact: true }).first();
    await expect(name).toHaveValue(pluginConfigNameWithAllFields);

    // Verify the description
    const desc = page.getByLabel('Description').first();
    await expect(desc).toHaveValue(description);
    // Verify the pills/tags are visible
    await uiCheckLabels(page, { env: 'production' });
    await uiCheckLabels(page, { version: 'v1.0' });

    // Verify Plugins
    await expect(page.getByTestId('plugin-response-rewrite')).toBeVisible();
  });

  await test.step('edit and update plugin config in detail page', async () => {
    // Click the Edit button in the detail page
    await pluginConfigsPom.startEdit(page);

    // Verify we're in edit mode - fields should be editable now
    const nameField = page.getByRole('textbox', { name: 'Name', exact: true }).first();
    await expect(nameField).toBeEnabled();

    // Update the description field
    const descriptionField = page.getByLabel('Description').first();
    await descriptionField.fill(
      'Updated description for testing all fields'
    );
    await uiFillLabels(page, { 'team': 'backend' });


    // Update response-rewrite plugin configuration
    const pluginsSection = pluginsPom.getSection(page);
    const responseRewritePlugin = pluginsSection.getByTestId(
      'plugin-response-rewrite'
    );
    await responseRewritePlugin.getByRole('button', { name: 'Edit' }).click();

    const editPluginDialog = pluginsPom.getEditDialog(page);
    const pluginEditor = await uiGetMonacoEditor(page, editPluginDialog);
    await uiFillMonacoEditor(
      page,
      pluginEditor,
      '{"body": "updated response body", "headers": {"X-Updated-Header": "updated-value"}}'
    );
    await pluginsPom.confirmSave(editPluginDialog);
    await expect(editPluginDialog).toBeHidden();

    // Click the Save button to save changes
    await pluginConfigsPom.save(page);

    // Verify we're back in detail view mode
    await pluginConfigsPom.isDetailPage(page);

    // Verify the updated fields
    // Verify description
    await expect(page.getByLabel('Description').first()).toHaveValue(
      'Updated description for testing all fields'
    );

    // Verify updated labels
    await uiCheckLabels(page, { env: 'production' });
    await uiCheckLabels(page, { version: 'v1.0' });
    await uiCheckLabels(page, { team: 'backend' });

    // Verify plugins - response-rewrite should still be there
    await expect(page.getByTestId('plugin-response-rewrite')).toBeVisible();

    // Return to list page and verify the plugin config exists
    await pluginConfigsPom.backToList(page);
    await pluginConfigsPom.isIndexPage(page);

    // Find the row with our plugin config
    const row = page.getByRole('row', { name: pluginConfigNameWithAllFields });
    await expect(row).toBeVisible();
  });

  await test.step('delete plugin config in detail page', async () => {
    // Navigate to detail page
    await pluginConfigsPom.openFromList(page, pluginConfigNameWithAllFields);
  await pluginConfigsPom.isDetailPage(page);

    // Delete the plugin config
    await pluginConfigsPom.startDelete(page);

    await page
      .getByRole('dialog', { name: 'Delete Plugin Config' })
      .getByRole('button', { name: 'Delete' })
      .click();

    // Will redirect to plugin configs page
    await pluginConfigsPom.isIndexPage(page);
    await uiHasToastMsg(page, {
      hasText: 'Delete Plugin Config Successfully',
    });
    await expect(
      page.getByRole('link', { name: pluginConfigNameWithAllFields })
    ).toBeHidden();

    // Final verification: Reload the page and check again to ensure it's really gone
    await page.reload();
    await pluginConfigsPom.isIndexPage(page);

    // After reload, the plugin config should still be gone
    await expect(
      page.getByRole('link', { name: pluginConfigNameWithAllFields })
    ).toBeHidden();
  });
});
