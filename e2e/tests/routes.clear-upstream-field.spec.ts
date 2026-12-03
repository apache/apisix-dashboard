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
import { uiChooseUpstreamSource, uiEnableSection,uiUpstreamSection } from '@e2e/pom/form';
import { routesPom } from '@e2e/pom/routes';
import { randomId } from '@e2e/utils/common';
import { e2eReq } from '@e2e/utils/req';
import { test } from '@e2e/utils/test';
import { uiChooseRef } from '@e2e/utils/ui/ref';
import { uiDeleteRoute } from '@e2e/utils/ui/routes';
import { uiFillUri } from '@e2e/utils/ui/tags';
import { uiFillUpstreamRequiredFields } from '@e2e/utils/ui/upstreams-form';
import { expect, type Page } from '@playwright/test';

import { getRouteReq } from '@/apis/routes';
import { postServiceReq } from '@/apis/services';
import { postUpstreamReq } from '@/apis/upstreams';
import { API_ROUTES, API_SERVICES, API_UPSTREAMS } from '@/config/constant';
import type { APISIXType } from '@/types/schema/apisix';

test.describe.configure({ mode: 'serial' });

const upstreamName = randomId('test-upstream');
const serviceName = randomId('test-service');
const routeNameForUpstreamId = randomId('test-route-upstream-id');
const routeNameForServiceId = randomId('test-route-service-id');
const routeUri1 = '/test-route-upstream-id';
const routeUri2 = '/test-route-service-id';

const upstreamNodes: APISIXType['UpstreamNode'][] = [
  { host: 'test.com', port: 80, weight: 100 },
  { host: 'test2.com', port: 80, weight: 100 },
];

let testUpstreamId: string;
let testServiceId: string;
const createdRouteIds = new Set<string>();

// Common helper functions
async function fillBasicRouteFields(
  page: Page,
  routeName: string,
  routeUri: string,
  method: string
) {
  await page.getByRole('textbox', { name: 'Name', exact: true }).first().fill(routeName);
  await uiFillUri(page, routeUri);

  // Select HTTP method
  await page.getByRole('combobox', { name: 'HTTP Methods' }).click();
  await page.getByRole('option', { name: method }).click();
  await page.keyboard.press('Escape');
}

async function fillUpstreamFields(
  page: Page,
  upstreamName: string,
  upstreamDesc: string
) {
  const upstreamSection = uiUpstreamSection(page);

  await uiFillUpstreamRequiredFields(upstreamSection, {
    nodes: upstreamNodes,
    name: upstreamName,
    desc: upstreamDesc,
  }, page);

  return upstreamSection;
}

async function verifyRouteData(
  page: Page,
  expectedIdField: 'upstream_id' | 'service_id',
  expectedIdValue: string
) {
  await routesPom.isDetailPage(page);

  // Get the route ID from URL
  const url = page.url();
  const routeId = url.split('/').pop();
  expect(routeId).toBeDefined();

  // Fetch route data via API to verify the upstream field was cleared
  const routeResponse = await getRouteReq(e2eReq, routeId!);
  const routeData = routeResponse.value;

  // Verify the expected ID field is preserved
  expect(routeData[expectedIdField]).toBe(expectedIdValue);

  // Verify upstream field is cleared (should be undefined or empty)
  expect(routeData.upstream).toBeUndefined();

  // The select shows what the route refers to
  const [label, name] =
    expectedIdField === 'upstream_id'
      ? ['Upstream ID', upstreamName]
      : ['Service ID', serviceName];
  await expect(
    page.getByRole('combobox', { name: label, exact: true })
  ).toContainText(name);

  return routeId!;
}

async function editRouteAndAddUpstream(
  page: Page,
  upstreamName: string,
  upstreamDesc: string,
  reference = false
) {
  // Click Edit button to enter edit mode
  await routesPom.startEdit(page);

  // Verify we're in edit mode
  const nameField = page.getByRole('textbox', { name: 'Name', exact: true }).first();
  await expect(nameField).toBeEnabled();

  // Add upstream configuration, which is off for a route of a service
  await uiEnableSection(page, 'Upstream');
  await uiChooseUpstreamSource(page, 'nodes');
  await fillUpstreamFields(page, upstreamName, upstreamDesc);

  // back to the referenced upstream, if the route has one
  if (reference) await uiChooseUpstreamSource(page, 'reference');

  // Submit the changes
  await routesPom.save(page);
}

test.beforeAll(async () => {
  // Create a test upstream for testing upstream_id scenario
  const upstreamResponse = await postUpstreamReq(e2eReq, {
    name: upstreamName,
    nodes: upstreamNodes,
  });
  testUpstreamId = upstreamResponse.data.value.id;

  // Create a test service for testing service_id scenario
  const serviceResponse = await postServiceReq(e2eReq, {
    name: serviceName,
    desc: 'Test service for route upstream field clearing',
  });
  testServiceId = serviceResponse.data.value.id;
});

test.afterEach(async () => {
  await Promise.all(
    Array.from(createdRouteIds).map((routeId) =>
      e2eReq.delete(`${API_ROUTES}/${routeId}`).catch(() => {
        // Ignore cleanup errors so tests can proceed; route may already be deleted.
      })
    )
  );
  createdRouteIds.clear();
});

test.afterAll(async () => {
  await e2eReq.delete(`${API_SERVICES}/${testServiceId}`).catch(() => {
    // Ignore cleanup errors; resource may already be deleted.
  });
  await e2eReq.delete(`${API_UPSTREAMS}/${testUpstreamId}`).catch(() => {
    // Ignore cleanup errors; resource may already be deleted.
  });
});

test('should clear upstream field when upstream_id exists (create and edit)', async ({
  page,
}) => {
  await routesPom.toAdd(page);

  await test.step('create route with both upstream and upstream_id', async () => {
    // Fill basic route fields
    await fillBasicRouteFields(page, routeNameForUpstreamId, routeUri1, 'GET');

    // Fill upstream fields
    await fillUpstreamFields(
      page,
      'test-upstream-inline',
      'test inline upstream'
    );

    // Set upstream_id (this should cause upstream field to be cleared)
    await uiChooseUpstreamSource(page, 'reference');
    await uiChooseRef(page, 'Upstream ID', testUpstreamId);
    await expect(
      page.getByRole('combobox', { name: 'Upstream ID', exact: true })
    ).toContainText(upstreamName);

    // Submit the form
    await routesPom.submitAdd(page);
  });

  await test.step('verify upstream field is cleared after creation', async () => {
    const routeId = await verifyRouteData(page, 'upstream_id', testUpstreamId);
    createdRouteIds.add(routeId);
  });

  await test.step('edit route and add upstream configuration again', async () => {
    await editRouteAndAddUpstream(
      page,
      'test-upstream-edit-1',
      'test upstream for editing',
      true
    );
  });

  await test.step('verify upstream field is still cleared after editing', async () => {
    const routeId = await verifyRouteData(page, 'upstream_id', testUpstreamId);
    createdRouteIds.add(routeId);
    await uiDeleteRoute(page);
  });
});

test('should clear upstream field when service_id exists (create and edit)', async ({
  page,
}) => {
  await routesPom.toAdd(page);

  await test.step('create route with both upstream and service_id', async () => {
    // Fill basic route fields
    await fillBasicRouteFields(page, routeNameForServiceId, routeUri2, 'POST');

    // Fill upstream fields
    await fillUpstreamFields(
      page,
      'test-upstream-inline-2',
      'test inline upstream 2'
    );

    // Set service_id (this should cause upstream field to be cleared)
    await uiChooseRef(page, 'Service ID', testServiceId);
    await expect(
      page.getByRole('combobox', { name: 'Service ID', exact: true })
    ).toContainText(serviceName);

    // Submit the form
    await routesPom.submitAdd(page);
  });

  await test.step('verify upstream field is cleared after creation', async () => {
    const routeId = await verifyRouteData(page, 'service_id', testServiceId);
    createdRouteIds.add(routeId);
  });

  await test.step('edit route and add upstream configuration again', async () => {
    await editRouteAndAddUpstream(
      page,
      'test-upstream-edit-2',
      'test upstream for editing 2'
    );
  });

  await test.step('verify upstream field is still cleared after editing', async () => {
    const routeId = await verifyRouteData(page, 'service_id', testServiceId);
    createdRouteIds.add(routeId);
    await uiDeleteRoute(page);
  });
});
