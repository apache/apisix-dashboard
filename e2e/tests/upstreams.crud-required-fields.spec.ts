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
import { e2eReq } from '@e2e/utils/req';
import { test } from '@e2e/utils/test';
import { uiCannotSubmitEmptyForm, uiHasToastMsg } from '@e2e/utils/ui';
import { uiCheckLabels,uiFillLabels } from '@e2e/utils/ui/labels';
import { uiRowMenuDelete } from '@e2e/utils/ui/list-rows';
import { uiCheckUpstreamRequiredFields, uiEditNode, uiFillUpstreamRequiredFields, uiNodeRow } from '@e2e/utils/ui/upstreams-form';
import { expect } from '@playwright/test';

import { deleteAllRoutes } from '@/apis/routes';
import { deleteAllUpstreams } from '@/apis/upstreams';
import type { APISIXType } from '@/types/schema/apisix';

const upstreamName = randomId('test-upstream');
const nodes: APISIXType['UpstreamNode'][] = [
  { host: 'test.com', port: 80, weight: 100 },
  { host: 'test2.com', port: 80, weight: 100 },
];

test.beforeAll(async () => {
  await deleteAllRoutes(e2eReq);
  await deleteAllUpstreams(e2eReq);
});

test('should CRUD upstream with required fields', async ({ page }) => {

  await upstreamsPom.toIndex(page);
  await upstreamsPom.isIndexPage(page);

  await upstreamsPom.getAddUpstreamBtn(page).click();
  await upstreamsPom.isAddPage(page);

  await test.step('cannot submit without required fields', async () => {
    await uiCannotSubmitEmptyForm(page, upstreamsPom);
  });

  await test.step('submit with required fields', async () => {
    await uiFillUpstreamRequiredFields(page, {
      name: upstreamName,
      nodes,
    });
    await upstreamsPom.submitAdd(page);
  });

  await test.step('auto navigate to upstream detail page', async () => {
    await upstreamsPom.isDetailPage(page);
    // Verify ID exists
    await expect(upstreamsPom.getViewIdBtn(page)).toBeVisible();
    await uiCheckUpstreamRequiredFields(page, {
      name: upstreamName,
      nodes,
    });
  });

  await test.step('can see upstream in list page', async () => {
    await upstreamsPom.backToList(page);
    await expect(page.getByRole('link', { name: upstreamName })).toBeVisible();
  });

  await test.step('navigate to upstream detail page', async () => {
    // Click on the upstream name to go to the detail page
    await upstreamsPom.openFromList(page, upstreamName);
    await upstreamsPom.isDetailPage(page);
    const name = page.getByRole('textbox', { name: 'Name', exact: true });
    await expect(name).toHaveValue(upstreamName);
  });

  await test.step('edit and update upstream in detail page', async () => {
    // Click the Edit button in the detail page
    await upstreamsPom.startEdit(page);

    // Verify we're in edit mode - fields should be editable now
    const nameField = page.getByRole('textbox', { name: 'Name', exact: true });
    await expect(nameField).toBeEnabled();

    // Update the description field
    const descriptionField = page.getByLabel('Description');
    await descriptionField.fill('Updated description for testing');

    // Add a single label in key:value format
    await uiFillLabels(page, { 'version': 'v1' });


    // Verify the label was added by checking if the input is cleared
    // This indicates the tag was successfully created

    // Change the host of a node
    await uiEditNode(page, nodes[1].host, { host: 'updated-test.com' });

    // Click the Save button to save changes
    await upstreamsPom.save(page);

    // Verify we're back in detail view mode
    await upstreamsPom.isDetailPage(page);

    // Verify the updated fields
    await expect(page.getByLabel('Description')).toHaveValue(
      'Updated description for testing'
    );

    await expect(uiNodeRow(page, 'updated-test.com')).toBeVisible();

    // check labels
    await uiCheckLabels(page, { version: 'v1' });

    // Return to list page and verify the upstream exists
    await upstreamsPom.backToList(page);
    await upstreamsPom.isIndexPage(page);

    // Find the row with our upstream
    const row = upstreamsPom.getRow(page, upstreamName);
    await expect(row).toBeVisible();
  });

  await test.step('delete upstream in detail page', async () => {
    // Delete the upstream
    await uiRowMenuDelete(page, upstreamsPom.getRow(page, upstreamName));

    await upstreamsPom.confirmDelete(page);

    // will redirect to upstreams page
    await upstreamsPom.isIndexPage(page);
    await uiHasToastMsg(page, {
      hasText: 'Delete Upstream Successfully',
    });
    await expect(page.getByRole('link', { name: upstreamName })).toBeHidden();
  });
});
