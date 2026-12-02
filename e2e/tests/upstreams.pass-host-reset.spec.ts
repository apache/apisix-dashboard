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
import { upstreamsPom } from '@e2e/pom/upstreams';
import { randomId } from '@e2e/utils/common';
import { test } from '@e2e/utils/test';
import { uiHasToastMsg } from '@e2e/utils/ui';
import { uiRowMenuDelete } from '@e2e/utils/ui/list-rows';
import { uiAddNode, uiSelectOption } from '@e2e/utils/ui/upstreams-form';
import { expect } from '@playwright/test';

/**
 * Test for GitHub issue #3294
 * Bug: pass_host is reset to default value "pass" when editing upstream nodes
 * @see https://github.com/apache/apisix-dashboard/issues/3294
 */
test('should preserve pass_host value when editing upstream nodes', async ({
  page,
}) => {
  const upstreamName = randomId('test-pass-host');

  // Navigate to upstream add page
  await upstreamsPom.toIndex(page);
  await upstreamsPom.isIndexPage(page);
  await upstreamsPom.getAddUpstreamBtn(page).click();
  await upstreamsPom.isAddPage(page);

  await test.step('create upstream with pass_host=node via UI', async () => {
    // Fill in the Name field
    await page.getByLabel('Name', { exact: true }).fill(upstreamName);

    await uiAddNode(page, { host: 'my-service.my-namespace.svc' });

    // Set pass_host to "node"
    await uiSelectOption(page, 'Pass Host', 'node');

    // Submit the form
    await upstreamsPom.getAddBtn(page).click();
    await uiHasToastMsg(page, {
      hasText: 'Add Upstream Successfully',
    });
  });

  await test.step('verify auto navigate to detail page', async () => {
    await upstreamsPom.isDetailPage(page);
  });

  await test.step('verify initial pass_host value is "node"', async () => {
    const passHostSection = page.getByRole('group', { name: 'Pass Host' });
    const passHostField = passHostSection.getByRole('combobox', {
      name: 'Pass Host',
      exact: true,
    });
    await expect(passHostField).toContainText('node');
    await expect(passHostField).toBeDisabled();
  });

  await test.step('click edit and add a new node', async () => {
    await page.getByRole('button', { name: 'Edit' }).click();

    await uiAddNode(page, {
      host: 'another-service.svc',
      port: 8080,
      weight: 1,
    });
  });

  await test.step('verify pass_host is still "node" before saving', async () => {
    const passHostSection = page.getByRole('group', { name: 'Pass Host' });
    const passHostField = passHostSection.getByRole('combobox', {
      name: 'Pass Host',
      exact: true,
    });
    // This is the bug check - pass_host should still be "node" not reset to "pass"
    await expect(passHostField).toContainText('node');
  });

  await test.step('save and verify pass_host is preserved', async () => {
    const saveBtn = page.getByRole('button', { name: 'Save' });
    await saveBtn.click();

    await uiHasToastMsg(page, {
      hasText: 'Edit Upstream Successfully',
    });

    // Verify we're back in detail view mode
    await upstreamsPom.isDetailPage(page);

    const passHostSection = page.getByRole('group', { name: 'Pass Host' });
    const passHostField = passHostSection.getByRole('combobox', {
      name: 'Pass Host',
      exact: true,
    });
    await expect(passHostField).toContainText('node');
    await expect(passHostField).toBeDisabled();
  });

  await test.step('verify pass_host is preserved after page reload', async () => {
    await page.reload();
    await page.waitForLoadState('load');
    await upstreamsPom.isDetailPage(page);

    const passHostSection = page.getByRole('group', { name: 'Pass Host' });
    const passHostField = passHostSection.getByRole('combobox', {
      name: 'Pass Host',
      exact: true,
    });
    await expect(passHostField).toContainText('node');
  });

  await test.step('delete upstream via UI', async () => {
    // Navigate to list page first to avoid ambiguity with node delete buttons
    await upstreamsPom.getUpstreamNavBtn(page).click();
    await upstreamsPom.isIndexPage(page);

    const row = page.getByRole('row', { name: upstreamName });
    await uiRowMenuDelete(page, row);

    await page
      .getByRole('dialog', { name: 'Delete Upstream' })
      .getByRole('button', { name: 'Delete' })
      .click();

    await uiHasToastMsg(page, {
      hasText: 'Delete Upstream Successfully',
    });
    await expect(page.getByRole('cell', { name: upstreamName })).toBeHidden();
  });
});

/**
 * Additional test to verify pass_host=rewrite is also preserved
 */
test('should preserve pass_host value "rewrite" when editing upstream nodes', async ({
  page,
}) => {
  const upstreamName = randomId('test-pass-host-rewrite');

  // Navigate to upstream add page
  await upstreamsPom.toIndex(page);
  await upstreamsPom.isIndexPage(page);
  await upstreamsPom.getAddUpstreamBtn(page).click();
  await upstreamsPom.isAddPage(page);

  await test.step('create upstream with pass_host=rewrite via UI', async () => {
    // Fill in the Name field
    await page.getByLabel('Name', { exact: true }).fill(upstreamName);

    await uiAddNode(page, { host: 'my-service.svc' });

    // Set pass_host to "rewrite"
    await uiSelectOption(page, 'Pass Host', 'rewrite');

    // Fill upstream_host (required when pass_host is "rewrite")
    await page.getByLabel('Upstream Host').fill('custom.host.example.com');

    // Submit the form
    await upstreamsPom.getAddBtn(page).click();
    await uiHasToastMsg(page, {
      hasText: 'Add Upstream Successfully',
    });
  });

  await test.step('verify auto navigate to detail page', async () => {
    await upstreamsPom.isDetailPage(page);
  });

  await test.step('verify initial values', async () => {
    const passHostSection = page.getByRole('group', { name: 'Pass Host' });
    const passHostField = passHostSection.getByRole('combobox', {
      name: 'Pass Host',
      exact: true,
    });
    await expect(passHostField).toContainText('rewrite');
    await expect(passHostField).toBeDisabled();

    const upstreamHostField = page.getByLabel('Upstream Host');
    await expect(upstreamHostField).toHaveValue('custom.host.example.com');
  });

  await test.step('edit and modify nodes', async () => {
    await page.getByRole('button', { name: 'Edit' }).click();

    const nodesSection = page.getByRole('group', { name: 'Nodes' });
    const firstRow = nodesSection.getByRole('row').nth(1);

    // Modify the existing node's weight
    await firstRow.getByLabel('Weight', { exact: true }).fill('10');
  });

  await test.step('verify values before saving', async () => {
    const passHostSection = page.getByRole('group', { name: 'Pass Host' });
    const passHostField = passHostSection.getByRole('combobox', {
      name: 'Pass Host',
      exact: true,
    });
    await expect(passHostField).toContainText('rewrite');

    const upstreamHostField = page.getByLabel('Upstream Host');
    await expect(upstreamHostField).toHaveValue('custom.host.example.com');
  });

  await test.step('save and verify values are preserved', async () => {
    const saveBtn = page.getByRole('button', { name: 'Save' });
    await saveBtn.click();

    await uiHasToastMsg(page, {
      hasText: 'Edit Upstream Successfully',
    });

    const passHostSection = page.getByRole('group', { name: 'Pass Host' });
    const passHostField = passHostSection.getByRole('combobox', {
      name: 'Pass Host',
      exact: true,
    });
    await expect(passHostField).toContainText('rewrite');
  });

  await test.step('delete upstream via UI', async () => {
    await upstreamsPom.getUpstreamNavBtn(page).click();
    await upstreamsPom.isIndexPage(page);

    const row = page.getByRole('row', { name: upstreamName });
    await uiRowMenuDelete(page, row);

    await page
      .getByRole('dialog', { name: 'Delete Upstream' })
      .getByRole('button', { name: 'Delete' })
      .click();

    await uiHasToastMsg(page, {
      hasText: 'Delete Upstream Successfully',
    });
    await expect(page.getByRole('cell', { name: upstreamName })).toBeHidden();
  });
});
