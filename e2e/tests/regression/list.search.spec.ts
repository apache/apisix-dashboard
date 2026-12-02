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

import { routesPom } from '@e2e/pom/routes';
import { safeClean } from '@e2e/utils/clean';
import { e2eReq } from '@e2e/utils/req';
import { test } from '@e2e/utils/test';
import { uiGoto } from '@e2e/utils/ui';
import { expect, type Page } from '@playwright/test';

// The conditions of a list are the parameters of the Admin API, so these cases
// run against the real server: what it matches is what the list shows.

const PREFIX = 'reg-search';
const SERVICE = `${PREFIX}-service`;
const UPSTREAM = `${PREFIX}-upstream`;
const CONSUMER = 'reg_search_consumer';
const OTHER_CONSUMER = 'reg_search_other';
const upstream = { type: 'roundrobin', nodes: { 'search.local:80': 1 } };

const ROUTES = [
  {
    id: `${PREFIX}-dot`,
    name: `${PREFIX} Order (v1.0)`,
    uri: `/${PREFIX}/orders`,
    labels: { regsearchteam: 'a', second: 'b', third: 'c', fourth: 'd' },
    service_id: SERVICE,
  },
  {
    // matches the name above if the dot and the brackets were an expression
    id: `${PREFIX}-plain`,
    name: `${PREFIX} Order v1x0`,
    uri: `/${PREFIX}/users`,
    upstream_id: UPSTREAM,
  },
];

const clean = () =>
  safeClean(async () => {
    for (const { id } of ROUTES) await e2eReq.delete(`/routes/${id}`);
    await e2eReq.delete(`/services/${SERVICE}`);
    await e2eReq.delete(`/upstreams/${UPSTREAM}`);
    await e2eReq.delete(`/consumers/${CONSUMER}/credentials/first`);
    await e2eReq.delete(`/consumers/${CONSUMER}/credentials/second`);
    await e2eReq.delete(`/consumers/${CONSUMER}`);
    await e2eReq.delete(`/consumers/${OTHER_CONSUMER}`);
  });

test.beforeAll(async () => {
  await clean();
  await e2eReq.put(`/upstreams/${UPSTREAM}`, upstream);
  await e2eReq.put(`/services/${SERVICE}`, { name: SERVICE, upstream });
  for (const { id, ...route } of ROUTES) {
    await e2eReq.put(`/routes/${id}`, {
      ...route,
      ...(!route.service_id && !route.upstream_id && { upstream }),
    });
  }
  await e2eReq.put('/consumers', {
    username: CONSUMER,
    labels: { regsearchteam: 'a' },
  });
  await e2eReq.put('/consumers', { username: OTHER_CONSUMER });
  for (const name of ['first', 'second']) {
    await e2eReq.put(`/consumers/${CONSUMER}/credentials/${name}`, {
      name: `${name}-credential`,
      plugins: { 'key-auth': { key: `${PREFIX}-${name}` } },
    });
  }
});

test.afterAll(clean);

const box = (page: Page, name: string) =>
  page.getByRole('searchbox', { name, exact: true });
const link = (page: Page, name: string) =>
  page.getByRole('link', { name, exact: true });
const [dot, plain] = ROUTES;
// every condition but the first of a list is behind this button
const filters = (page: Page) =>
  page.getByRole('button', { name: /^Filters/ });

const expectOnly = async (page: Page, shown: string, hidden: string) => {
  await expect(link(page, shown)).toBeVisible();
  await expect(link(page, hidden)).toBeHidden();
};

test('a name matches what is typed as it is, in any case', async ({ page }) => {
  await uiGoto(page, '/routes?page=7');
  const name = box(page, 'Search by name');
  await name.pressSequentially('ORDER (V1.0');

  await expectOnly(page, dot.name, plain.name);
  // in the address, from the first page, and the box keeps the focus
  await expect(page).toHaveURL(
    (url) =>
      url.searchParams.get('name') === 'ORDER (V1.0' &&
      !url.searchParams.has('page')
  );
  await expect(name).toBeFocused();

  await name.fill('');
  await expect(page).toHaveURL((url) => !url.searchParams.has('name'));
});

for (const [label, typed, key] of [
  ['URI', `${PREFIX}/ORDERS`, 'uri'],
  ['Label key', 'regsearchteam', 'label'],
  ['Service ID', SERVICE, 'service_id'],
] as const) {
  test(`routes are searched by ${key}`, async ({ page }) => {
    await routesPom.toIndex(page);
    await filters(page).click();
    await box(page, label).fill(typed);

    await expectOnly(page, dot.name, plain.name);
    await expect(page).toHaveURL((url) => url.searchParams.get(key) === typed);
  });
}

test('conditions narrow one another and an address restores them', async ({
  page,
}) => {
  await uiGoto(page, `/routes?name=${PREFIX}&upstream_id=${UPSTREAM}`);

  await expect(box(page, 'Search by name')).toHaveValue(PREFIX);
  await expect(filters(page)).toHaveAccessibleName('Filters 1');
  await expectOnly(page, plain.name, dot.name);

  await filters(page).click();
  await expect(box(page, 'Upstream ID')).toHaveValue(UPSTREAM);
  await box(page, 'Label key').fill('regsearchteam');
  await expect(page.getByText('No matching results')).toBeVisible();
  await expect(filters(page)).toHaveAccessibleName('Filters 2');

  // clearing the filters leaves the search by name
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(filters(page)).toHaveAccessibleName('Filters');
  await expect(page).toHaveURL(
    (url) =>
      url.searchParams.get('name') === PREFIX &&
      !url.searchParams.has('label') &&
      !url.searchParams.has('upstream_id')
  );
  await expect(link(page, dot.name)).toBeVisible();
});

test('the boxes follow the address when it changes', async ({ page }) => {
  await routesPom.toIndex(page);
  await box(page, 'Search by name').fill('v1x0');
  await expectOnly(page, plain.name, dot.name);

  // the navigation entry is the list without a condition
  await routesPom.getRouteNavBtn(page).click();
  await expect(box(page, 'Search by name')).toHaveValue('');
  // other routes can fill the first page, so count rows instead of naming one
  const rows = page.getByRole('row').filter({ has: page.getByRole('link') });
  await expect.poll(() => rows.count()).toBeGreaterThan(1);
});

test('a list that cannot be read again keeps its rows', async ({ page }) => {
  await uiGoto(page, `/routes?name=${PREFIX}`);
  await expect(link(page, dot.name)).toBeVisible();

  let fail = true;
  await page.route(
    (url) => url.pathname.endsWith('/apisix/admin/routes'),
    (route) =>
      fail
        ? route.fulfill({ status: 500, json: { error_msg: 'search broke' } })
        : route.fallback()
  );
  await box(page, 'Search by name').fill('v1x0');
  const alert = page.getByRole('alert').filter({ hasText: 'Retry' });
  await expect(alert).toBeVisible({ timeout: 30_000 });
  await expect(link(page, dot.name)).toBeVisible();

  fail = false;
  await alert.getByRole('button', { name: 'Retry' }).click();
  await expectOnly(page, plain.name, dot.name);
  await expect(alert).toBeHidden();
});

test('a list that never loaded shows the error page', async ({ page }) => {
  let fail = true;
  await page.route(
    (url) => url.pathname.endsWith('/apisix/admin/routes'),
    (route) =>
      fail
        ? route.fulfill({ status: 500, json: { error_msg: 'list broke' } })
        : route.fallback()
  );
  await uiGoto(page, `/routes?name=${PREFIX}`);
  const retry = page.getByRole('button', { name: 'Retry' });
  await expect(retry).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole('table')).toBeHidden();

  fail = false;
  await retry.click();
  await expect(link(page, dot.name)).toBeVisible();
});

test('consumers are searched by label key', async ({ page }) => {
  await uiGoto(page, '/consumers');
  await box(page, 'Label key').fill('regsearchteam');

  await expect(link(page, CONSUMER)).toBeVisible();
  await expect(link(page, OTHER_CONSUMER)).toBeHidden();
});

test('credentials are searched by name', async ({ page }) => {
  await uiGoto(page, `/consumers/detail/${CONSUMER}/credentials`);
  await box(page, 'Search by name').fill('FIRST');

  await expect(link(page, 'first-credential')).toBeVisible();
  await expect(link(page, 'second-credential')).toBeHidden();
});

test('a row shows three labels and counts the others', async ({ page }) => {
  await uiGoto(page, `/routes?name=${PREFIX}`);
  const row = page.getByRole('row').filter({ has: link(page, dot.name) });

  await expect(row.getByText('+1', { exact: true })).toBeVisible();
});

for (const list of ['routes', 'stream_routes', 'services', 'consumers']) {
  test(`the toolbar of ${list} is one box, the filters and Add`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await uiGoto(page, `/${list}`);
    const table = page.getByRole('table');
    await expect(table).toBeVisible();

    // nothing scrolls sideways
    const overflow = await table.evaluate((node) => {
      const frame = node.parentElement!;
      return frame.scrollWidth - frame.clientWidth;
    });
    expect(overflow).toBe(0);
    await expect(page.getByRole('searchbox')).toHaveCount(1);
    const search = (await page.getByRole('searchbox').boundingBox())!;
    const add = (await page
      .getByRole('link', { name: /^Add / })
      .boundingBox())!;
    expect(search.width).toBe(320);
    expect(add.height).toBe(search.height);
    expect(add.y).toBe(search.y);
  });
}
