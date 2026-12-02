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
import { servicesPom } from '@e2e/pom/services';
import { randomId } from '@e2e/utils/common';
import { e2eReq } from '@e2e/utils/req';
import { test } from '@e2e/utils/test';
import {
  uiFillMonacoEditor,
  uiGetMonacoEditor,
  uiHasToastMsg,
} from '@e2e/utils/ui';
import { uiDetailEdit } from '@e2e/utils/ui/detail';
import { expect, type Request } from '@playwright/test';

import {
  deleteAllServices,
  getServiceReq,
  putServiceReq,
} from '@/apis/services';
import { API_PREFIX, API_SERVICES } from '@/config/constant';

test.beforeAll(async () => {
  await deleteAllServices(e2eReq);
});

test.afterAll(async () => {
  await deleteAllServices(e2eReq);
});

test('a service with only a plugin is created without an upstream', async ({
  page,
}) => {
  const name = randomId('svc-plugins-only-add');
  const bodies: Record<string, unknown>[] = [];
  page.on('request', (req: Request) => {
    if (
      req.method() === 'POST' &&
      req.url().includes(`${API_PREFIX}${API_SERVICES}`)
    ) {
      bodies.push(req.postDataJSON() as Record<string, unknown>);
    }
  });

  await servicesPom.toAdd(page);
  await servicesPom.isAddPage(page);
  await page.getByRole('textbox', { name: 'Name' }).first().fill(name);

  await page.getByRole('button', { name: 'Select Plugins' }).click();
  const selectDialog = page.getByRole('dialog', { name: 'Select Plugins' });
  await selectDialog.getByPlaceholder('Search').fill('public-api');
  await selectDialog
    .getByTestId('plugin-public-api')
    .getByRole('button', { name: 'Add' })
    .click();
  const addDialog = page.getByRole('dialog', { name: 'Add Plugin' });
  const editor = await uiGetMonacoEditor(page, addDialog);
  await uiFillMonacoEditor(page, editor, '{}');
  await addDialog.getByRole('button', { name: 'Add' }).click();
  await expect(addDialog).toBeHidden();

  await servicesPom.getAddBtn(page).click();
  await uiHasToastMsg(page, { hasText: 'Add Service Successfully' });
  await servicesPom.isDetailPage(page);

  expect(bodies).toHaveLength(1);
  expect(bodies[0]).not.toHaveProperty('upstream');
  expect(bodies[0]).not.toHaveProperty('upstream_id');
  expect(bodies[0]).toHaveProperty(['plugins', 'public-api']);
});

// The form always shows the inline upstream section. Saving a service that has
// no upstream must not turn the defaults of that section into an upstream.
test('a service without an upstream stays without one after an edit', async ({
  page,
}) => {
  const id = randomId('svc-plugins-only');
  await putServiceReq(e2eReq, {
    id,
    name: id,
    plugins: { 'limit-count': { count: 2, time_window: 60, rejected_code: 503 } },
  });

  await servicesPom.toIndex(page);
  await page.goto(`./services/detail/${id}`);
  await servicesPom.isDetailPage(page);
  await uiDetailEdit(page);
  await page.getByLabel('Description').first().fill('edited');
  await page.getByRole('button', { name: 'Save' }).click();
  await uiHasToastMsg(page, { hasText: 'Edit Service Successfully' });

  const stored = (await getServiceReq(e2eReq, id)).value;
  expect(stored.desc).toBe('edited');
  expect(stored.upstream).toBeUndefined();
  expect(stored.upstream_id).toBeUndefined();
  expect(stored.plugins).toHaveProperty('limit-count');
});
