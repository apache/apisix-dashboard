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

import { consumersPom } from '@e2e/pom/consumers';
import { routesPom } from '@e2e/pom/routes';
import { safeClean } from '@e2e/utils/clean';
import { e2eReq } from '@e2e/utils/req';
import { test } from '@e2e/utils/test';
import { uiChooseRef } from '@e2e/utils/ui/ref';
import { expect } from '@playwright/test';

import { deleteAllRoutes, putRouteReq } from '@/apis/routes';
import { deleteAllUpstreams, putUpstreamReq } from '@/apis/upstreams';
import { API_CONSUMER_GROUPS } from '@/config/constant';
import type { APISIXType } from '@/types/schema/apisix';

const UPSTREAM_ID = 'ref-upstream';
// `&` shows whether a name is escaped on its way to the screen
const UPSTREAM_NAME = 'ref R&D backend';
const ROUTE_ID = 'ref-route';
const DANGLING_ROUTE_ID = 'ref-dangling-route';
const MISSING_ID = 'ref-gone-upstream';
const GROUP_ID = 'ref-group';

const clean = () =>
  safeClean(
    () => deleteAllRoutes(e2eReq),
    () => deleteAllUpstreams(e2eReq),
    () => e2eReq.delete(`${API_CONSUMER_GROUPS}/${GROUP_ID}`)
  );

const upstream = (id: string, name: string) =>
  putUpstreamReq(e2eReq, {
    id,
    name,
    type: 'roundrobin',
    nodes: { 'ref.local:80': 1 },
  } as APISIXType['Upstream']);

const route = (id: string, upstream_id: string) =>
  putRouteReq(e2eReq, {
    id,
    name: id,
    uri: `/${id}`,
    upstream_id,
  } as APISIXType['Route']);

test.beforeAll(async () => {
  await clean();
  await upstream(UPSTREAM_ID, UPSTREAM_NAME);
  await upstream(MISSING_ID, 'ref soon deleted upstream');
  await route(ROUTE_ID, UPSTREAM_ID);
  await route(DANGLING_ROUTE_ID, MISSING_ID);
  // the gateway refuses a reference to nothing, so it is made afterwards.
  // `force` goes in the URL, the request adapter does not send `params`
  await e2eReq.delete(`/upstreams/${MISSING_ID}?force=true`);
  await e2eReq.put(`${API_CONSUMER_GROUPS}/${GROUP_ID}`, { plugins: {} });
});

test.afterAll(clean);

test('a stored reference shows the name of what it refers to', async ({
  page,
}) => {
  await routesPom.toDetail(page, ROUTE_ID);

  await expect(
    page.getByRole('combobox', { name: 'Upstream ID', exact: true })
  ).toContainText(UPSTREAM_NAME);
});

test('a reference to nothing keeps the id and warns, without a toast', async ({
  page,
}) => {
  await routesPom.toDetail(page, DANGLING_ROUTE_ID);

  await expect(page.getByText('No Upstream with this ID')).toBeVisible();
  await expect(
    page.getByRole('combobox', { name: 'Upstream ID', exact: true })
  ).toContainText(MISSING_ID);
  await expect(page.getByTestId('toast')).toBeHidden();
});

test('a resource is chosen from the list', async ({ page }) => {
  await consumersPom.toAdd(page);
  await consumersPom.isAddPage(page);

  await uiChooseRef(page, 'Group ID', GROUP_ID);

  await expect(
    page.getByRole('combobox', { name: 'Group ID', exact: true })
  ).toContainText(GROUP_ID);
});

test('below the select are a link that adds one and a refresh', async ({
  page,
}) => {
  await consumersPom.toAdd(page);
  await consumersPom.isAddPage(page);

  const link = page.getByRole('link', { name: 'Add Consumer Group' });
  await expect(link).toHaveAttribute('href', /\/consumer_groups\/add$/);
  // a new tab, so that the half filled form stays
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(
    page.getByRole('button', { name: 'Refresh Consumer Group' })
  ).toBeEnabled();
});
