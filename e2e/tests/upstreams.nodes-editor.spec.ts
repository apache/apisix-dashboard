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
import { uiAddNode, uiDeleteNode, uiEditNode, uiNodeRow, uiNodeRows, uiTryAddNode } from '@e2e/utils/ui/upstreams-form';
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
  const id = upstreamsPom.idFromUrl(page);
  const upstream = (await getUpstreamReq(e2eReq, id))
    .value as APISIXType['Upstream'];
  return upstream.nodes as APISIXType['UpstreamNode'][];
};

test('the nodes table sends what is on the screen', async ({ page }) => {
  await upstreamsPom.toAdd(page);
  await upstreamsPom.isAddPage(page);
  await page
    .getByRole('textbox', { name: 'Name', exact: true })
    .fill(randomId('nodes-editor'));

  await test.step('a node that is changed in its dialog is submitted', async () => {
    await uiAddNode(page, { host: 'a.example.com' });
    await uiEditNode(page, 'a.example.com', { weight: 7 });
    await upstreamsPom.submitAdd(page);
    await upstreamsPom.isDetailPage(page);
    expect(await storedNodes(page)).toEqual([
      { host: 'a.example.com', port: 80, weight: 7, priority: 0 },
    ]);
  });

  await test.step('an emptied port stays empty', async () => {
    await uiNodeRow(page, 'a.example.com')
      .getByRole('button', { name: 'Edit' })
      .click();
    const dialog = page.getByRole('dialog', { name: 'Edit Node' });
    await dialog.getByRole('textbox', { name: 'Port', exact: true }).fill('');
    await dialog.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(dialog).toBeHidden();
    await upstreamsPom.save(page);
    const [node] = await storedNodes(page);
    expect(node.host).toBe('a.example.com');
    expect(node.port).toBeUndefined();
  });

  await test.step('a removed node is not sent', async () => {
    await uiAddNode(page, { host: 'b.example.com' });
    await uiDeleteNode(page, 'b.example.com');
    await upstreamsPom.save(page);
    expect(await storedNodes(page)).toHaveLength(1);
  });
});

test('an invalid node is refused by its dialog and not added', async ({
  page,
}) => {
  await upstreamsPom.toAdd(page);
  await upstreamsPom.isAddPage(page);

  // without a host the dialog stays and says so
  const dialog = await uiTryAddNode(page, { port: 80 });
  await expect(dialog.getByRole('textbox', { name: 'Host' })).toHaveAttribute(
    'aria-invalid',
    'true'
  );
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(uiNodeRows(page)).toHaveCount(0);
});
