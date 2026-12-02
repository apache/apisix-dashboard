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
import { e2eReq } from '@e2e/utils/req';
import { test } from '@e2e/utils/test';
import { expect, type Locator, type Page } from '@playwright/test';

import {
  API_CONSUMERS,
  API_CREDENTIALS,
  API_ROUTES,
  API_SECRETS,
  API_UPSTREAMS,
} from '@/config/constant';

const PREFIX = 'bulk-delete-e2e';
const FREE = `${PREFIX}-free`;
const USED = `${PREFIX}-used`;
const ROUTE = `${PREFIX}-route`;

const cleanUp = async () => {
  await e2eReq.delete(`${API_ROUTES}/${ROUTE}`).catch(() => undefined);
  for (const id of [FREE, USED]) {
    await e2eReq.delete(`${API_UPSTREAMS}/${id}`).catch(() => undefined);
  }
};

test.beforeEach(async () => {
  await cleanUp();
  for (const id of [FREE, USED]) {
    await e2eReq.put(`${API_UPSTREAMS}/${id}`, {
      name: id,
      nodes: { 'example.com:80': 1 },
    });
  }
  await e2eReq.put(`${API_ROUTES}/${ROUTE}`, {
    uri: `/${PREFIX}`,
    upstream_id: USED,
  });
});

test.afterAll(cleanUp);

test('deletes the selected rows and tells what was refused', async ({
  page,
}) => {
  await upstreamsPom.toIndex(page);
  await page.getByRole('searchbox').first().fill(PREFIX);
  const free = page.getByRole('checkbox', { name: `Select ${FREE}` });
  const used = page.getByRole('checkbox', { name: `Select ${USED}` });
  const all = page.getByRole('checkbox', {
    name: 'Select all rows on this page',
  });
  const remove = page.getByRole('button', { name: 'Delete selected' });
  await expect(free).toBeVisible();
  await expect(remove).toBeHidden();

  await test.step('a change of the search drops the selection', async () => {
    await free.click();
    await expect(page.getByText('Selected: 1')).toBeVisible();
    await page.getByRole('searchbox').first().fill(`${PREFIX}-`);
    await expect(remove).toBeHidden();
    await expect(free).not.toBeChecked();
  });

  await all.click();
  await expect(page.getByText('Selected: 2')).toBeVisible();
  await remove.click();
  const dialog = page.getByRole('dialog', { name: 'Delete selected items' });
  await expect(dialog.getByRole('listitem')).toHaveCount(2);
  await dialog.getByRole('button', { name: 'Delete', exact: true }).click();

  const failures = page.getByRole('alert').filter({ hasText: USED });
  await expect(failures).toContainText(
    'Items that could not be deleted: 1. Items deleted: 1.'
  );
  await expect(failures).toContainText(ROUTE);
  await expect(free).toBeHidden();
  await expect(used).not.toBeChecked();
});

const selectAll = (page: Page) =>
  page.getByRole('checkbox', { name: 'Select all rows on this page' });
const deleteSelected = (page: Page) =>
  page.getByRole('button', { name: 'Delete selected' });
const confirmDelete = (page: Page) =>
  page
    .getByRole('dialog', { name: 'Delete selected items' })
    .getByRole('button', { name: 'Delete', exact: true })
    .click();

/** Searches and waits until it is in the address, which drops a selection. */
const search = async (page: Page, text: string) => {
  await upstreamsPom.toIndex(page);
  await page.getByRole('searchbox').first().fill(text);
  await expect(page).toHaveURL(new RegExp(`name=${text}`));
};

/** How far the middle of a box is from the middle of its cell. */
const offCenter = (box: Locator) =>
  box.evaluate((element) => {
    const middle = (e: Element) => {
      const { y, height } = e.getBoundingClientRect();
      return y + height / 2;
    };
    return Math.abs(middle(element) - middle(element.closest('th, td')!));
  });

test('the boxes sit in the middle of their cells', async ({ page }) => {
  await search(page, PREFIX);
  const row = page.getByRole('checkbox', { name: `Select ${FREE}` });
  await expect(row).toBeVisible();
  expect(await offCenter(selectAll(page))).toBeLessThan(0.6);
  expect(await offCenter(row)).toBeLessThan(0.6);
});

test('a cancelled confirmation deletes nothing', async ({ page }) => {
  const deletions: string[] = [];
  page.on('request', (request) => {
    if (request.method() === 'DELETE') deletions.push(request.url());
  });
  await search(page, PREFIX);
  await page.getByRole('checkbox', { name: `Select ${FREE}` }).click();
  await expect(selectAll(page)).toHaveAttribute('aria-checked', 'mixed');
  await deleteSelected(page).click();
  const dialog = page.getByRole('dialog', { name: 'Delete selected items' });
  await expect(dialog.getByRole('listitem')).toHaveText([FREE]);
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText('Selected: 1')).toBeVisible();
  expect(deletions).toEqual([]);
});

test('a row that someone else deleted counts as deleted', async ({ page }) => {
  await search(page, PREFIX);
  await page.getByRole('checkbox', { name: `Select ${FREE}` }).click();
  await e2eReq.delete(`${API_UPSTREAMS}/${FREE}`);
  await deleteSelected(page).click();
  await confirmDelete(page);
  await expect(page.getByText('Deleted items: 1')).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test.describe('across pages', () => {
  const PAGED = 'bulk-page-e2e';
  const ids = Array.from({ length: 11 }, (_, i) => `${PAGED}-${i + 10}`);
  const removeAll = async () => {
    for (const id of ids) {
      await e2eReq.delete(`${API_UPSTREAMS}/${id}`).catch(() => undefined);
    }
  };

  const paged = (page: Page) =>
    page.getByRole('checkbox', { name: new RegExp(`^Select ${PAGED}`) });
  /** The second page of the search, once the search is answered. */
  const secondPage = async (page: Page) => {
    await search(page, PAGED);
    await expect(paged(page)).toHaveCount(10);
    await page.getByRole('button', { name: 'Page 2' }).click();
    await expect(paged(page)).toHaveCount(1);
  };

  test.beforeEach(async () => {
    await removeAll();
    for (const id of ids) {
      await e2eReq.put(`${API_UPSTREAMS}/${id}`, {
        name: id,
        nodes: { 'example.com:80': 1 },
      });
    }
  });

  test.afterEach(removeAll);

  test('a selection does not follow to another page', async ({ page }) => {
    await search(page, PAGED);
    await expect(paged(page)).toHaveCount(10);
    await selectAll(page).click();
    await expect(page.getByText('Selected: 10')).toBeVisible();
    await page.getByRole('button', { name: 'Page 2' }).click();
    await expect(paged(page)).toHaveCount(1);
    await expect(deleteSelected(page)).toBeHidden();
    await expect(selectAll(page)).not.toBeChecked();
  });

  test('emptying the last page shows the one before', async ({ page }) => {
    await secondPage(page);
    await selectAll(page).click();
    await deleteSelected(page).click();
    await confirmDelete(page);
    await expect(paged(page)).toHaveCount(10);
  });
});

test('deletes secrets, whose address has the manager', async ({ page }) => {
  const id = `${PREFIX}-secret`;
  await e2eReq.put(`${API_SECRETS}/vault/${id}`, {
    uri: 'http://example.com',
    prefix: 'kv/apisix',
    token: 'token',
  });
  await page.goto('./secrets');
  await page.getByRole('checkbox', { name: `Select ${id}` }).click();
  await deleteSelected(page).click();
  await confirmDelete(page);
  await expect(page.getByRole('link', { name: id })).toBeHidden();
  await expect(page.getByText('Deleted items: 1')).toBeVisible();
});

test('deletes the credentials of a consumer', async ({ page }) => {
  const username = 'bulk_delete_e2e';
  const ids = ['first', 'second'];
  await e2eReq.put(API_CONSUMERS, { username });
  for (const id of ids) {
    await e2eReq.put(`${API_CREDENTIALS(username)}/${id}`, {
      plugins: { 'key-auth': { key: `${username}-${id}` } },
    });
  }
  try {
    await page.goto(`./consumers/detail/${username}/credentials`);
    await selectAll(page).click();
    await deleteSelected(page).click();
    await confirmDelete(page);
    await expect(page.getByText('Deleted items: 2')).toBeVisible();
    for (const id of ids) {
      await expect(page.getByRole('link', { name: id })).toBeHidden();
    }
  } finally {
    await e2eReq.delete(`${API_CONSUMERS}/${username}`);
  }
});
