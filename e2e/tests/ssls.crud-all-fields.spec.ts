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
import { sslsPom } from '@e2e/pom/ssls';
import { genTLS } from '@e2e/utils/common';
import { e2eReq } from '@e2e/utils/req';
import { test } from '@e2e/utils/test';
import { uiHasToastMsg } from '@e2e/utils/ui';
import { uiCheckLabels } from '@e2e/utils/ui/labels';
import { uiFillSSLRequiredFields } from '@e2e/utils/ui/ssls';
import { uiExpectTag } from '@e2e/utils/ui/tags';
import { expect } from '@playwright/test';

import { deleteAllSSLs } from '@/apis/ssls';
import type { APISIXType } from '@/types/schema/apisix';

const snis = [
  'full-test.example.com',
  'www.full-test.example.com',
  'api.full-test.example.com',
];

const initialLabels = {
  env: 'production',
  version: 'v1',
  team: 'backend',
};

test.beforeAll(async () => {
  await deleteAllSSLs(e2eReq);
});

test('should CRUD SSL with all fields', async ({ page }) => {
  test.slow();

  // Generate TLS certificates at runtime
  const { cert, key } = await genTLS();
  const sslDataAllFields: Partial<APISIXType['SSL']> = {
    snis,
    cert,
    key,
    labels: initialLabels,
    status: 1, // Enabled
  };

  await sslsPom.toIndex(page);
  await sslsPom.isIndexPage(page);

  await sslsPom.getAddSSLBtn(page).click();
  await sslsPom.isAddPage(page);

  await test.step('fill in all fields', async () => {
    // Fill in required fields
    await uiFillSSLRequiredFields(page, sslDataAllFields);

    // A new SSL is enabled
    await expect(
      page.getByRole('switch', { name: 'Status', exact: true })
    ).toBeChecked();

    // Add SSL Protocols
    const sslProtocolsField = page.getByRole('combobox', {
      name: 'SSL Protocols',
    });
    await sslProtocolsField.click();
    await page.getByRole('option', { name: 'TLSv1.2' }).click();
    await page.getByRole('option', { name: 'TLSv1.3' }).click();
    await page.keyboard.press('Escape');

    // Verify protocols are selected
    const protocolsContainer = sslProtocolsField.locator('..');
    await expect(protocolsContainer).toContainText('TLSv1.2');
    await expect(protocolsContainer).toContainText('TLSv1.3');

    // Submit the form
    await sslsPom.submitAdd(page);

    // Navigate back to list
    await sslsPom.toIndex(page);
    await sslsPom.isIndexPage(page);
  });

  await test.step('navigate to detail and verify all fields', async () => {
    // Click View to go to detail page
    const firstSni = snis[0];
    await sslsPom.openFromList(page, firstSni);
  await sslsPom.isDetailPage(page);

    // Verify ID exists
    await sslsPom.expectId(page, sslsPom.idFromUrl(page));

    // Verify SNIs
    for (const sniValue of snis) {
      await uiExpectTag(page, 'SNIs', sniValue);
    }

    // Verify certificate
    const cert1Field = page.getByRole('textbox', { name: 'Certificate 1' });
    await expect(cert1Field).toBeVisible();

    // Verify Status
    await expect(
      page.getByRole('switch', { name: 'Status', exact: true })
    ).toBeChecked();

    // Verify SSL Protocols
    const protocolsField = page.getByRole('combobox', {
      name: 'SSL Protocols',
    });
    const protocolsContainer = protocolsField.locator('..');
    await expect(protocolsContainer).toContainText('TLSv1.2');
    await expect(protocolsContainer).toContainText('TLSv1.3');

    // Verify Labels
    await uiCheckLabels(page, initialLabels);
  });

  await test.step('verify can enter edit mode', async () => {
    // Click the Edit button
    await sslsPom.startEdit(page);

    // Verify we're in edit mode
    const cert1Field = page.getByRole('textbox', { name: 'Certificate 1' });
    await expect(cert1Field).toBeEnabled();

    // Cancel without making changes, which asks nothing and leaves the page
    await sslsPom.cancel(page);
    await sslsPom.isIndexPage(page);
  });

  await test.step('delete SSL in detail page', async () => {
    // Navigate to detail page
    const firstSni = snis[0];
    await sslsPom.openFromList(page, firstSni);
  await sslsPom.isDetailPage(page);

    // Delete the SSL
    await sslsPom.startDelete(page);

    await page
      .getByRole('dialog', { name: 'Delete SSL' })
      .getByRole('button', { name: 'Delete' })
      .click();

    // Will redirect to SSLs page
    await sslsPom.isIndexPage(page);
    await uiHasToastMsg(page, {
      hasText: 'Delete SSL Successfully',
    });
    await expect(page.getByRole('cell', { name: firstSni })).toBeHidden();

    // Final verification: Reload the page and check again
    await page.reload();
    await page.waitForLoadState('load');
    await sslsPom.isIndexPage(page);

    // After reload, the SSL should still be gone
    await expect(page.getByRole('cell', { name: firstSni })).toBeHidden();
  });
});
