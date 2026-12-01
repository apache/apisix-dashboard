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
import { uiHasToastMsg } from '@e2e/utils/ui';
import { expect } from '@playwright/test';

import {
  deleteAllServices,
  getServiceReq,
  putServiceReq,
} from '@/apis/services';

test.beforeAll(async () => {
  await deleteAllServices(e2eReq);
});

test.afterAll(async () => {
  await deleteAllServices(e2eReq);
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
  await page.getByRole('button', { name: 'Edit' }).click();
  await page.getByLabel('Description').first().fill('edited');
  await page.getByRole('button', { name: 'Save' }).click();
  await uiHasToastMsg(page, { hasText: 'Edit Service Successfully' });

  const stored = (await getServiceReq(e2eReq, id)).value;
  expect(stored.desc).toBe('edited');
  expect(stored.upstream).toBeUndefined();
  expect(stored.upstream_id).toBeUndefined();
  expect(stored.plugins).toHaveProperty('limit-count');
});
