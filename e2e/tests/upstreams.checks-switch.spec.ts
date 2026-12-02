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
import { uiFillHTTPStatuses, uiHasToastMsg } from '@e2e/utils/ui';
import { uiDetailEdit } from '@e2e/utils/ui/detail';
import { uiAddNode } from '@e2e/utils/ui/upstreams-form';
import { expect } from '@playwright/test';

import { deleteAllUpstreams, getUpstreamReq } from '@/apis/upstreams';
import type { APISIXType } from '@/types/schema/apisix';

test.beforeAll(async () => {
  await deleteAllUpstreams(e2eReq);
});

test.afterAll(async () => {
  await deleteAllUpstreams(e2eReq);
});

test('the health check switches decide what is sent', async ({ page }) => {
  await upstreamsPom.toAdd(page);
  await upstreamsPom.isAddPage(page);
  await page.getByLabel('Name', { exact: true }).fill(randomId('checks-switch'));
  await uiAddNode(page, { host: 'a.example.com' });

  const health = page.getByRole('group', { name: 'Health Check' });
  const checks = health.getByRole('switch', { name: 'Health Check' });
  const passive = health.getByRole('switch', { name: 'Passive' });

  // Fill a field of both sections, then switch them off again.
  await checks.click();
  await health.getByLabel('HTTP Path').fill('/health');
  // A comma stays inside one header line, and statuses are stored as numbers.
  const active = health.getByRole('group', { name: 'Active', exact: true });
  await uiFillHTTPStatuses(
    active.getByLabel('HTTP Request Headers'),
    'Accept: text/html,application/json'
  );
  await uiFillHTTPStatuses(
    active
      .getByRole('group', { name: 'Healthy', exact: true })
      .getByLabel('HTTP Statuses'),
    '200',
    '302'
  );
  await passive.click();
  await expect(health.getByRole('group', { name: 'Passive' })).toContainText(
    'Type'
  );
  await passive.click();
  await upstreamsPom.getAddBtn(page).click();
  await uiHasToastMsg(page, { hasText: 'Add Upstream Successfully' });
  await upstreamsPom.isDetailPage(page);

  const id = page.url().split('/').pop()!;
  const stored = (await getUpstreamReq(e2eReq, id))
    .value as APISIXType['Upstream'];
  expect(stored.checks?.active?.http_path).toBe('/health');
  expect(stored.checks?.passive).toBeUndefined();
  expect(stored.checks?.active?.http_request_headers).toEqual([
    'Accept: text/html,application/json',
  ]);
  expect(stored.checks?.active?.healthy?.http_statuses).toEqual([200, 302]);

  // The switches cannot be operated on the read-only detail page.
  await expect(checks).toBeDisabled();
  await expect(passive).toBeDisabled();

  await uiDetailEdit(page);
  await checks.click();
  await expect(health.getByRole('group', { name: 'Active' })).toBeHidden();
  await page.getByRole('button', { name: 'Save' }).click();
  await uiHasToastMsg(page, { hasText: 'Edit Upstream Successfully' });
  const after = (await getUpstreamReq(e2eReq, id))
    .value as APISIXType['Upstream'];
  expect(after.checks).toBeUndefined();
});
