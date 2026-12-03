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
import { consumerGroupsPom } from '@e2e/pom/consumer_groups';
import { pluginsPom } from '@e2e/pom/plugins';
import { e2eReq } from '@e2e/utils/req';
import { test } from '@e2e/utils/test';
import { uiFillMonacoEditor, uiGetMonacoEditor } from '@e2e/utils/ui';
import { expect } from '@playwright/test';

import { deleteAllConsumerGroups } from '@/apis/consumer_groups';

test.beforeAll(async () => {
  await deleteAllConsumerGroups(e2eReq);
});

test('should CRUD Consumer Group with required fields', async ({ page }) => {
  const testId = 'test-consumer-group-required';

  await consumerGroupsPom.toIndex(page);
  await consumerGroupsPom.isIndexPage(page);

  await test.step('create consumer group with required fields', async () => {
    // Navigate to add page
    await consumerGroupsPom.getAddConsumerGroupBtn(page).click();
    await consumerGroupsPom.isAddPage(page);

    // Fill in the ID
    const idField = page.getByRole('textbox', { name: 'ID', exact: true });
    await idField.clear();
    await idField.fill(testId);

    // Add a minimal plugin (UI requires at least one plugin)
    const selectPluginsBtn = page.getByRole('button', {
      name: 'Select Plugins',
    });
    await selectPluginsBtn.click();

    const selectPluginsDialog = page.getByRole('dialog', {
      name: 'Select Plugins',
    });
    const searchInput = selectPluginsDialog.getByPlaceholder('Search');
    await searchInput.fill('basic-auth');

    await pluginsPom.pick(selectPluginsDialog, 'basic-auth');

    const addPluginDialog = pluginsPom.getAddDialog(page);
    const pluginEditor = await uiGetMonacoEditor(page, addPluginDialog);
    await uiFillMonacoEditor(page, pluginEditor, '{"hide_credentials": true}');

    await pluginsPom.confirmAdd(addPluginDialog);
    await expect(addPluginDialog).toBeHidden();

    // Submit the form
    await consumerGroupsPom.submitAdd(page);

    // Should navigate to detail page
    await consumerGroupsPom.isDetailPage(page);
  });

  await test.step('verify consumer group in detail page', async () => {
    // Verify the ID
    await consumerGroupsPom.expectId(page, testId);
  });

  await test.step('verify consumer group exists in list', async () => {
    // Navigate to list page
    await consumerGroupsPom.backToList(page);
    await consumerGroupsPom.isIndexPage(page);

    // Verify consumer group exists in list
    // Target the id text, not the cell's accessible name: the identifier
    // cell also holds a copy control, so the cell's name is "<id> Copy" and
    // an exact match on the id alone no longer applies.
    await expect(
      page.getByRole('table').getByText(testId, { exact: true })
    ).toBeVisible();
  });

  await test.step('navigate to detail and verify can edit', async () => {
    // Click View button to go to detail page
    await consumerGroupsPom.openFromList(page, new RegExp(testId));
    await consumerGroupsPom.isDetailPage(page);

    // Click Edit button
    await consumerGroupsPom.startEdit(page);

    // Verify we're in edit mode
    const descField = page.getByRole('textbox', { name: 'Description' });
    await expect(descField).toBeEnabled();

    // A form without changes closes without a question
    await consumerGroupsPom.cancel(page);
    await consumerGroupsPom.isIndexPage(page);
    await consumerGroupsPom.openFromList(page, new RegExp(testId));
  });

  await test.step('delete consumer group', async () => {
    // Click Delete button
    await consumerGroupsPom.startDelete(page);

    // Confirm deletion in dialog
    await page
      .getByRole('dialog', { name: 'Delete Consumer Group' })
      .getByRole('button', { name: 'Delete' })
      .click();

    // Should redirect to list page
    await consumerGroupsPom.isIndexPage(page);

    // Verify consumer group is deleted
    // Target the id text, not the cell's accessible name: the identifier
    // cell also holds a copy control, so the cell's name is "<id> Copy" and
    // an exact match on the id alone no longer applies.
    await expect(
      page.getByRole('table').getByText(testId, { exact: true })
    ).toBeHidden();
  });
});

