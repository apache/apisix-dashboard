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
import { randomId } from '@e2e/utils/common';
import { e2eReq } from '@e2e/utils/req';
import { test } from '@e2e/utils/test';
import { uiGoto } from '@e2e/utils/ui';
import { uiOpenRowMenu } from '@e2e/utils/ui/list-rows';
import { expect } from '@playwright/test';

import { putRouteReq } from '@/apis/routes';
import type { APISIXType } from '@/types/schema/apisix';

test('a row has one link to its detail and a menu named after it', async ({
  page,
}) => {
  const name = randomId('list-menu');
  await putRouteReq(e2eReq, {
    name,
    uri: `/list-menu/${name}`,
    methods: ['GET'],
    upstream: { type: 'roundrobin', nodes: { 'list-menu.local:80': 1 } },
  } as APISIXType['Route']);

  await uiGoto(page, '/routes');
  const row = page.getByRole('row', { name });
  await expect(row).toBeVisible();

  // The identifier is the link, and the other actions are in the menu.
  await expect(row.getByRole('link')).toHaveCount(1);
  await expect(row.getByRole('button', { name: 'Delete' })).toHaveCount(0);

  await uiOpenRowMenu(row);
  const items = page.getByRole('menuitem');
  await expect(items).toHaveCount(1);
  // what destroys comes last
  await expect(items.last()).toHaveText('Delete');
  await page.keyboard.press('Escape');

  await row.getByRole('link').click();
  await expect(page).toHaveURL((url) =>
    url.pathname.includes('/routes/detail')
  );
});

test('a page size that the table has no option for is the default', async ({
  page,
}) => {
  await uiGoto(page, '/routes');
  const url = new URL(page.url());
  url.searchParams.set('page_size', '7');
  url.searchParams.set('page', 'abc');
  await page.goto(url.toString());

  await expect(
    page
      .getByRole('combobox', { name: 'Rows per page' })
      .filter({ hasText: '10 / page' })
  ).toBeVisible();
  await expect(page).toHaveURL(
    (u) =>
      u.searchParams.get('page_size') === '10' &&
      u.searchParams.get('page') === '1'
  );
});
