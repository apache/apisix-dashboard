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

// Edge: upstream node port boundaries. APISIX accepts 1..65535 (TCP/UDP).
// Out-of-range and non-positive ports must be rejected with clear feedback.

import { upstreamsPom } from '@e2e/pom/upstreams';
import { safeClean } from '@e2e/utils/clean';
import { randomId } from '@e2e/utils/common';
import { e2eReq } from '@e2e/utils/req';
import { test } from '@e2e/utils/test';
import { uiAddNode, uiTryAddNode } from '@e2e/utils/ui/upstreams-form';
import { expect } from '@playwright/test';

import { deleteAllRoutes } from '@/apis/routes';
import { deleteAllServices } from '@/apis/services';
import { deleteAllUpstreams, getUpstreamReq } from '@/apis/upstreams';

const broadClean = () =>
  safeClean(
    () => deleteAllRoutes(e2eReq),
    () => deleteAllServices(e2eReq),
    () => deleteAllUpstreams(e2eReq)
  );

test.beforeAll(broadClean);

test.afterAll(broadClean);

const fillSingleNode = async (
  page: import('@playwright/test').Page,
  name: string,
  host: string,
  port: string
) => {
  await upstreamsPom.toAdd(page);
  await upstreamsPom.isAddPage(page);
  await page.getByRole('textbox', { name: 'Name', exact: true }).fill(name);

  // Weight must be a positive integer for APISIX to accept the upstream.
  await uiAddNode(page, { host, port: Number(port), weight: 1 });
};

test('port 65535 is accepted', async ({ page }) => {
  const name = randomId('edge-port-max');
  await fillSingleNode(page, name, 'max-port.local', '65535');

  await upstreamsPom.submitAdd(page);
  await upstreamsPom.isDetailPage(page);

  const upstreamId = page.url().split('/').pop()!;
  const up = (await getUpstreamReq(e2eReq, upstreamId)).value;
  expect(up.nodes?.[0]?.port).toBe(65535);
});

test('port 0 is rejected', async ({ page }) => {
  await upstreamsPom.toAdd(page);
  await upstreamsPom.isAddPage(page);
  await page
    .getByRole('textbox', { name: 'Name', exact: true })
    .fill(randomId('edge-port-zero'));

  const dialog = await uiTryAddNode(page, {
    host: 'zero-port.local',
    port: 0,
    weight: 1,
  });
  // The dialog says why and keeps the node out of the form.
  await expect(
    dialog.getByText('Too small: expected number to be >=1')
  ).toBeVisible();
  await expect(dialog).toBeVisible();
});

test('port 65536 (out of range) is rejected', async ({ page }) => {
  await upstreamsPom.toAdd(page);
  await upstreamsPom.isAddPage(page);
  await page
    .getByRole('textbox', { name: 'Name', exact: true })
    .fill(randomId('edge-port-overflow'));

  const dialog = await uiTryAddNode(page, {
    host: 'over-port.local',
    port: 65536,
    weight: 1,
  });
  // The dialog says why and keeps the node out of the form.
  await expect(
    dialog.getByText('Too big: expected number to be <=65535')
  ).toBeVisible();
  await expect(dialog).toBeVisible();
});
