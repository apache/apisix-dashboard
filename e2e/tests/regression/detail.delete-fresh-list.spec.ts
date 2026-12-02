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
import { randomId } from '@e2e/utils/common';
import { e2eReq } from '@e2e/utils/req';
import { test } from '@e2e/utils/test';
import { uiHasToastMsg } from '@e2e/utils/ui';
import { uiDetailDelete } from '@e2e/utils/ui/detail';
import { expect } from '@playwright/test';

import { deleteAllRoutes } from '@/apis/routes';

test.beforeEach(async () => {
  await deleteAllRoutes(e2eReq);
});

test('the list does not show a route that was just deleted on its page', async ({
  page,
}) => {
  const name = randomId('fresh-list');
  await e2eReq.put(`/routes/${name}`, {
    name,
    uri: `/${name}`,
    upstream: { type: 'roundrobin', nodes: { 'fresh-list.local:80': 1 } },
  });

  // the list is cached from here on, and the delete follows at once
  await routesPom.toIndex(page);
  const row = page.getByRole('row', { name });
  await row.getByRole('link').click();
  await routesPom.isDetailPage(page);
  await uiDetailDelete(page);
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Delete' })
    .click();
  await uiHasToastMsg(page, { hasText: 'Delete Route Successfully' });

  await routesPom.isIndexPage(page);
  await expect(row).toBeHidden();
});
