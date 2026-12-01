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
import { uiHasToastMsg } from '@e2e/utils/ui';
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

const storedNodes = async (page: import('@playwright/test').Page) => {
  const id = page.url().split('/').pop()!;
  const upstream = (await getUpstreamReq(e2eReq, id))
    .value as APISIXType['Upstream'];
  return upstream.nodes as APISIXType['UpstreamNode'][];
};

test('the nodes table sends what is on the screen', async ({ page }) => {
  await upstreamsPom.toAdd(page);
  await upstreamsPom.isAddPage(page);
  await page.getByLabel('Name', { exact: true }).fill(randomId('nodes-editor'));

  await test.step('a cell that is typed in and not left is submitted', async () => {
    const row = await uiAddNode(page, { host: 'a.example.com' });
    // The weight has the focus when the submit button is clicked.
    await row.getByLabel('Weight', { exact: true }).fill('7');
    await upstreamsPom.getAddBtn(page).click();
    await uiHasToastMsg(page, { hasText: 'Add Upstream Successfully' });
    await upstreamsPom.isDetailPage(page);
    // The nodes table is read-only on the detail page.
    await expect(page.getByRole('button', { name: 'Add a Node' })).toBeHidden();
    await expect(
      page.getByRole('group', { name: 'Nodes' }).getByLabel('Host')
    ).toHaveCount(0);
    expect(await storedNodes(page)).toEqual([
      { host: 'a.example.com', port: 80, weight: 7, priority: 0 },
    ]);
  });

  await test.step('an emptied port stays empty', async () => {
    await page.getByRole('button', { name: 'Edit' }).click();
    const row = page
      .getByRole('group', { name: 'Nodes' })
      .getByRole('row')
      .filter({ has: page.getByLabel('Host', { exact: true }) })
      .first();
    await row.getByLabel('Port', { exact: true }).fill('');
    await page.getByRole('button', { name: 'Save' }).click();
    await uiHasToastMsg(page, { hasText: 'Edit Upstream Successfully' });
    const [node] = await storedNodes(page);
    expect(node.host).toBe('a.example.com');
    expect(node.port).toBeUndefined();
  });

  await test.step('a row can be removed and a bad host shows its error', async () => {
    await page.getByRole('button', { name: 'Edit' }).click();
    const nodes = page.getByRole('group', { name: 'Nodes' });
    const row = await uiAddNode(page, { host: 'b.example.com' });
    await row.getByLabel('Host', { exact: true }).fill('');
    await row.getByLabel('Weight', { exact: true }).click();
    await expect(nodes.getByRole('alert')).toBeVisible();
    await row.getByRole('button', { name: 'Delete' }).click();
    await expect(nodes.getByRole('alert')).toBeHidden();
    await page.getByRole('button', { name: 'Save' }).click();
    await uiHasToastMsg(page, { hasText: 'Edit Upstream Successfully' });
    expect(await storedNodes(page)).toHaveLength(1);
  });
});

test('an invalid node blocks the submit and shows its error', async ({
  page,
}) => {
  await upstreamsPom.toAdd(page);
  await upstreamsPom.isAddPage(page);
  await page.getByLabel('Name', { exact: true }).fill(randomId('nodes-invalid'));
  // The host stays empty and no cell is visited before the submit.
  await page.getByRole('button', { name: 'Add a Node' }).click();
  await upstreamsPom.getAddBtn(page).click();
  await expect(
    page.getByRole('group', { name: 'Nodes' }).getByRole('alert')
  ).toBeVisible();
  await expect(page).toHaveURL(/\/upstreams\/add/);
});
