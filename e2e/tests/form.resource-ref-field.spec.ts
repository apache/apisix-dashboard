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
import { consumersPom } from '@e2e/pom/consumers';
import { e2eReq } from '@e2e/utils/req';
import { test } from '@e2e/utils/test';
import { uiGoto } from '@e2e/utils/ui';
import { expect } from '@playwright/test';

import { API_CONSUMER_GROUPS, API_CONSUMERS } from '@/config/constant';

const stamp = Date.now();
const groupId = `ref-field-group-${stamp}`;
const groupName = 'Ref Field Group';
const consumerName = `ref_field_consumer_${stamp}`;

test.beforeAll(async () => {
  await e2eReq.put(`${API_CONSUMER_GROUPS}/${groupId}`, {
    name: groupName,
    plugins: {},
  });
  await e2eReq.put(`${API_CONSUMERS}/${consumerName}`, {
    username: consumerName,
    group_id: groupId,
  });
});

test.afterAll(async () => {
  await e2eReq.delete(`${API_CONSUMERS}/${consumerName}`).catch(() => {
    // already removed
  });
  await e2eReq.delete(`${API_CONSUMER_GROUPS}/${groupId}`).catch(() => {
    // already removed
  });
});

test.describe('the group id field of a consumer', () => {
  test('links to the group once the id resolves', async ({ page }) => {
    await consumersPom.toAdd(page);
    await consumersPom.isAddPage(page);

    await page.getByLabel('Group ID').fill(groupId);
    const link = page.getByRole('link', {
      name: `View Consumer Group: ${groupName}`,
    });
    await expect(link).toBeVisible();
    await link.click();
    // The typed id is an unsaved change, so leaving asks first.
    await page
      .getByRole('dialog', { name: 'Unsaved Changes' })
      .getByRole('button', { name: 'Discard Changes' })
      .click();
    await expect(page).toHaveURL(new RegExp(`/consumer_groups/detail/${groupId}`));
  });

  test('warns about an id that does not exist, without a toast', async ({
    page,
  }) => {
    await consumersPom.toAdd(page);
    await consumersPom.isAddPage(page);

    await page.getByLabel('Group ID').fill('no-such-group');
    await expect(
      page.getByRole('img', { name: 'No Consumer Group with this ID' })
    ).toBeVisible();
    await expect(page.getByTestId('toast')).toBeHidden();
  });

  test('does not look anything up while the id is still being typed', async ({
    page,
  }) => {
    await consumersPom.toAdd(page);
    await consumersPom.isAddPage(page);

    const lookups: string[] = [];
    page.on('request', (r) => {
      if (r.url().includes(`${API_CONSUMER_GROUPS}/`)) lookups.push(r.url());
    });
    await page.getByLabel('Group ID').pressSequentially('abcdef', { delay: 30 });
    await expect(
      page.getByRole('img', { name: 'No Consumer Group with this ID' })
    ).toBeVisible();
    // Only the finished id is looked up, never one of its prefixes.
    expect(lookups.length).toBeGreaterThan(0);
    for (const url of lookups) expect(url.endsWith('/abcdef')).toBe(true);
  });

  test('keeps the link usable on a read only detail page', async ({ page }) => {
    await uiGoto(page, '/consumers/detail/$username', {
      username: consumerName,
    });
    await consumersPom.isDetailPage(page);

    await expect(page.getByLabel('Group ID')).toHaveValue(groupId);
    await expect(page.getByLabel('Group ID')).toBeDisabled();
    await page
      .getByRole('link', { name: `View Consumer Group: ${groupName}` })
      .click();
    await expect(page).toHaveURL(new RegExp(`/consumer_groups/detail/${groupId}`));
  });
});
