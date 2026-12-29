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
import { e2eReq } from '@e2e/utils/req';
import { test } from '@e2e/utils/test';
import { expect, type Page } from '@playwright/test';
import { readFile } from 'fs/promises';

import { API_GLOBAL_RULES } from '@/config/constant';

type Plugins = Record<string, Record<string, unknown>>;

const purge = async () => {
  const res = await e2eReq.get(API_GLOBAL_RULES);
  for (const item of res.data?.list || []) {
    await e2eReq.delete(`${API_GLOBAL_RULES}/${item.value.id}`);
  }
};
const putRule = (id: string, plugins: Plugins) =>
  e2eReq.put(`${API_GLOBAL_RULES}/${id}`, { plugins });
const readRules = async (): Promise<Record<string, string[]>> => {
  const res = await e2eReq.get(API_GLOBAL_RULES);
  return Object.fromEntries(
    (res.data?.list || []).map(
      (item: { value: { id: string; plugins: Plugins } }) => [
        item.value.id,
        Object.keys(item.value.plugins).sort(),
      ]
    )
  );
};

const next = (page: Page) =>
  page.getByRole('button', { name: 'Next', exact: true });

/** Through the steps up to the start button, with the backup downloaded. */
const toStart = async (page: Page) => {
  // check, decide, preview
  await next(page).click();
  await next(page).click();
  await next(page).click();
  const start = page.getByRole('button', { name: 'Start migration' });
  await expect(start).toBeDisabled();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download backup' }).click();
  const file = await (await download).path();
  return { start, backup: JSON.parse(await readFile(file, 'utf8')) };
};

test.describe.configure({ mode: 'serial' });

test.beforeEach(purge);

test.afterAll(purge);

test('non-standard rules are migrated through the steps', async ({ page }) => {
  await putRule('legacy', {
    cors: {},
    'limit-count': {
      count: 5,
      time_window: 60,
      policy: 'redis',
      redis_host: '127.0.0.1',
      redis_password: 'keep-me',
    },
  });
  await putRule('old-name', { gzip: {} });
  await putRule('hollow', {});
  await pom.toIndex(page);
  await page.getByRole('link', { name: 'Migrate' }).click();
  await expect(page.getByRole('row', { name: /legacy/ })).toContainText(
    'Split into'
  );
  await expect(page.getByRole('row', { name: /old-name/ })).toContainText(
    'Rename to gzip'
  );

  await next(page).click();
  await expect(
    page.getByRole('checkbox', { name: 'Delete empty rule hollow' })
  ).toBeChecked();
  await next(page).click();
  await expect(
    page.getByText('Create rule gzip (plugins: gzip)')
  ).toBeVisible();
  await expect(page.getByText('briefly not checked')).toContainText(
    'limit-count'
  );
  await next(page).click();
  const download = page.waitForEvent('download');
  const start = page.getByRole('button', { name: 'Start migration' });
  await expect(start).toBeDisabled();
  await page.getByRole('button', { name: 'Download backup' }).click();
  const backup = await readFile(await (await download).path(), 'utf8');
  expect(backup).toContain('legacy');
  await expect(page.getByTestId('deleted-list')).toContainText(
    'Empty rule hollow'
  );
  await expect(start).toBeDisabled();
  await page.getByRole('checkbox', { name: /permanently deleted/ }).check();
  // nothing was written before the start
  expect(Object.keys(await readRules()).sort()).toEqual([
    'hollow',
    'legacy',
    'old-name',
  ]);

  await start.click();
  await expect(
    page.getByText('The migration completed successfully.')
  ).toBeVisible();
  expect(await readRules()).toEqual({
    cors: ['cors'],
    gzip: ['gzip'],
    'limit-count': ['limit-count'],
  });
  const moved = await e2eReq.get(`${API_GLOBAL_RULES}/limit-count`);
  expect(moved.data.value.plugins['limit-count'].redis_password).toBe(
    'keep-me'
  );
  expect(
    await page.evaluate(() => localStorage.getItem('global_rules:migration'))
  ).toBeNull();

  await page.getByRole('link', { name: 'Back to Global Rules' }).click();
  await expect(page.getByText('highly recommended')).toBeHidden();
});

test('a plugin that cannot be created again is put back', async ({ page }) => {
  await putRule('old-name', { gzip: {} });
  await page.route(/\/apisix\/admin\/global_rules\/gzip$/, (route) =>
    route.request().method() === 'PUT'
      ? route.fulfill({ status: 500, json: { error_msg: 'forced failure' } })
      : route.fallback()
  );
  await pom.toIndex(page);
  await page.getByRole('link', { name: 'Migrate' }).click();
  const { start } = await toStart(page);
  await start.click();
  await expect(
    page.getByText('forced failure. All removed plugins have been restored')
  ).toBeVisible();
  expect(await readRules()).toEqual({ 'old-name': ['gzip'] });
});

test('an unfinished migration can be continued after a reload', async ({
  page,
}) => {
  await putRule('old-name', { gzip: {} });
  const rule = /\/apisix\/admin\/global_rules\/gzip$/;
  // the create never answers, as when the page is closed in the middle
  await page.route(rule, (route) =>
    route.request().method() === 'PUT' ? undefined : route.fallback()
  );
  await pom.toIndex(page);
  await page.getByRole('link', { name: 'Migrate' }).click();
  const { start } = await toStart(page);
  await start.click();
  await expect(
    page.getByText('Completed write operations: 1 of 2.')
  ).toBeVisible();
  expect(await readRules()).toEqual({});

  page.on('dialog', (dialog) => void dialog.accept());
  // leaving drops the request, so the create never reaches the gateway
  await pom.toIndex(page);
  await page.unroute(rule);
  await expect(page.getByText('is unfinished')).toBeVisible();
  await page.getByRole('link', { name: 'Migrate' }).click();
  await expect(page.getByText('removed from their rules: gzip.')).toBeVisible();
  await page.getByRole('button', { name: 'Resume migration' }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Resume migration' })
    .click();
  await expect(
    page.getByText('The migration completed successfully.')
  ).toBeVisible();
  expect(await readRules()).toEqual({ gzip: ['gzip'] });
});

test('leaving during a run asks first', async ({ page }) => {
  await putRule('old-name', { gzip: {} });
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route(/\/apisix\/admin\/global_rules\/gzip$/, async (route) => {
    if (route.request().method() === 'PUT') await held;
    await route.fallback();
  });
  await pom.toIndex(page);
  await page.getByRole('link', { name: 'Migrate' }).click();
  const { start } = await toStart(page);
  await start.click();
  const progress = page.getByText('Completed write operations: 1 of 2.');
  await expect(progress).toBeVisible();

  const away = page.getByRole('link', { name: 'Routes', exact: true });
  const dialog = page.getByRole('dialog', {
    name: 'Leave during the migration',
  });
  await away.click();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(progress).toBeVisible();

  await away.click();
  await dialog.getByRole('button', { name: 'Leave', exact: true }).click();
  await page.getByRole('link', { name: 'Global Rules', exact: true }).click();
  await page.getByRole('link', { name: 'Migrate' }).click();
  await expect(page.getByText('still in progress in this tab')).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Resume migration' })
  ).toBeHidden();

  release();
  await expect(page.getByText('still in progress in this tab')).toBeHidden();
  expect(await readRules()).toEqual({ gzip: ['gzip'] });
});
