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
import { safeClean } from '@e2e/utils/clean';
import { e2eReq } from '@e2e/utils/req';
import { test } from '@e2e/utils/test';
import { uiDetailEdit } from '@e2e/utils/ui/detail';
import { uiAddNode } from '@e2e/utils/ui/upstreams-form';
import { expect } from '@playwright/test';

import { deleteAllRoutes } from '@/apis/routes';
import { deleteAllServices } from '@/apis/services';
import { deleteAllUpstreams } from '@/apis/upstreams';

// A route loader takes what is cached, however old, and `useSuspenseQuery`
// does not fetch again for a second. A list read just before a write therefore
// came back without it, and stayed so until something else fetched it.

const NAME = 'reg-list-after-write';
const RENAMED = 'reg-list-after-write-renamed';

const clean = () =>
  safeClean(async () => {
    await deleteAllRoutes(e2eReq);
    await deleteAllServices(e2eReq);
    await deleteAllUpstreams(e2eReq);
  });

test.beforeAll(clean);

test.afterAll(clean);

test('a list read just before a write shows the write', async ({ page }) => {
  // With the clock held still nothing cached ever ages, so the case does not
  // depend on how fast the steps below run.
  await page.clock.setFixedTime(new Date());
  const cell = (name: string) =>
    page.getByRole('cell', { name, exact: true });

  await upstreamsPom.toIndex(page);
  await upstreamsPom.isIndexPage(page);
  await expect(page.getByText('No Upstreams yet')).toBeVisible();

  await upstreamsPom.getAddUpstreamBtn(page).click();
  await upstreamsPom.isAddPage(page);
  await page.getByLabel('Name', { exact: true }).fill(NAME);
  await uiAddNode(page, { host: 'list.local', port: 80, weight: 1 });
  await upstreamsPom.getAddBtn(page).click();
  await upstreamsPom.isDetailPage(page);

  await upstreamsPom.getUpstreamNavBtn(page).click();
  await expect(cell(NAME)).toBeVisible();

  await page.getByRole('row', { name: NAME }).getByRole('link').click();
  await upstreamsPom.isDetailPage(page);
  await uiDetailEdit(page);
  await page.getByLabel('Name', { exact: true }).fill(RENAMED);
  await page.getByRole('button', { name: 'Save' }).click();
  await upstreamsPom.isDetailPage(page);

  await upstreamsPom.getUpstreamNavBtn(page).click();
  await expect(cell(RENAMED)).toBeVisible();
});
