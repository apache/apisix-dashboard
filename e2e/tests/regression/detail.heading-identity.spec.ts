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
import { safeClean } from '@e2e/utils/clean';
import { e2eReq } from '@e2e/utils/req';
import { test } from '@e2e/utils/test';
import { uiGoto } from '@e2e/utils/ui';
import { uiDetailEdit, uiExpectDetailId } from '@e2e/utils/ui/detail';
import { expect } from '@playwright/test';

import { deleteAllRoutes, putRouteReq } from '@/apis/routes';
import type { APISIXType } from '@/types/schema/apisix';

// #3453 item 2: every detail heading read "Route Detail", so identifying
// which of a dozen similarly-named routes you had opened meant reading the
// id field further down the form. #3441 fixed the browser-tab title; the
// on-page heading stayed generic.

const ROUTE_ID = 'reg-heading-identity';
// A name distinct from the id, so an assertion on the heading cannot pass
// by accidentally matching the name.
const ROUTE_NAME = 'reg heading identity route';

const clean = () => safeClean(() => deleteAllRoutes(e2eReq));

test.beforeAll(async () => {
  await clean();
  await putRouteReq(e2eReq, {
    id: ROUTE_ID,
    name: ROUTE_NAME,
    uri: '/reg-heading-identity',
    methods: ['GET'],
    // A route needs one of plugins / upstream / service_id alongside its
    // uri, or the Admin API rejects it.
    upstream: { type: 'roundrobin', nodes: { 'heading.local:80': 1 } },
  } as APISIXType['Route']);
});

test.afterAll(clean);

test('the detail heading names the resource, and edit mode says so', async ({
  page,
}) => {
  await uiGoto(page, '/routes/detail/$id', { id: ROUTE_ID });

  // Scoped to the page body, so that a heading of a dialog (the settings
  // dialog can open by itself) cannot make the lookup resolve two elements.
  const heading = page.getByRole('main').getByRole('heading', { level: 1 });
  await expect(heading).toHaveText(ROUTE_NAME);
  await uiExpectDetailId(page, ROUTE_ID);

  // Edit mode has its own string (`info.edit.title`), or the user is left
  // with no "you are editing" signal.
  await uiDetailEdit(page);
  await expect(heading).toHaveText('Edit Route');
  await expect(page.getByRole('main')).toContainText(`(${ROUTE_NAME})`);
});
