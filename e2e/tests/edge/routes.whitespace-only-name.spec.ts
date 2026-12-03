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

// Edge: a whitespace-only `name` value must NOT be silently accepted as a
// valid name. Either the field validation rejects it, or the API rejects
// and a toast surfaces the error.

import { uiUpstreamSection } from '@e2e/pom/form';
import { routesPom } from '@e2e/pom/routes';
import { e2eReq } from '@e2e/utils/req';
import { test } from '@e2e/utils/test';
import { uiFillUri } from '@e2e/utils/ui/tags';
import { uiFillUpstreamRequiredFields } from '@e2e/utils/ui/upstreams-form';
import { expect } from '@playwright/test';

import { deleteAllRoutes } from '@/apis/routes';
import type { APISIXType } from '@/types/schema/apisix';

const nodes: APISIXType['UpstreamNode'][] = [
  { host: 'ws-a.local', port: 80, weight: 100 },
  { host: 'ws-b.local', port: 80, weight: 100 },
];

test.beforeAll(async () => {
  await deleteAllRoutes(e2eReq);
});

test.afterAll(async () => {
  await deleteAllRoutes(e2eReq);
});

test('whitespace-only route name is rejected', async ({ page }) => {
  await routesPom.toAdd(page);
  await routesPom.isAddPage(page);

  await page.getByRole('textbox', { name: 'Name', exact: true }).first().fill('     ');
  await uiFillUri(page, '/edge/whitespace');
  await page.getByRole('combobox', { name: 'HTTP Methods' }).click();
  await page.getByRole('option', { name: 'GET' }).click();
  await page.keyboard.press('Escape');

  const upstreamSection = uiUpstreamSection(page);
  await uiFillUpstreamRequiredFields(
    upstreamSection,
    { nodes, name: 'edge-ws-up', desc: 'edge' }
  );

  // The form rejects the blank name, so the Add button cannot be used.
  await expect(routesPom.getAddBtn(page)).toBeDisabled();
});
