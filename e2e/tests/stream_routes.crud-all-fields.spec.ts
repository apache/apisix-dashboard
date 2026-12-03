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
import { randomInt } from 'node:crypto';

import { streamRoutesPom } from '@e2e/pom/stream_routes';
import { randomId } from '@e2e/utils/common';
import { test } from '@e2e/utils/test';
import { uiFillLabels } from '@e2e/utils/ui/labels';
import {
  uiCheckStreamRouteRequiredFields,
  uiFillStreamRouteRequiredFields,
} from '@e2e/utils/ui/stream_routes';
import { uiAddTag } from '@e2e/utils/ui/tags';
import { uiAddNode } from '@e2e/utils/ui/upstreams-form';
import { expect } from '@playwright/test';

test.describe.configure({ mode: 'serial' });

test('CRUD stream route with all fields', async ({ page }) => {
  // Navigate to stream routes page
  await streamRoutesPom.toIndex(page);
  await expect(page.getByRole('heading', { name: 'Stream Routes' })).toBeVisible();

  // Navigate to add page
  await streamRoutesPom.toAdd(page);
  await expect(page.getByRole('heading', { name: 'Add Stream Route' })).toBeVisible({ timeout: 30000 });

  // Use unique server addresses to avoid collisions when running tests in parallel
  const uniqueId = randomId('test');
  // numbers of their own: the id has characters that are not digits of any base
  const uniqueIpSuffix = randomInt(10, 250);
  const uniquePortOffset = randomInt(1000);
  const streamRouteData = {
    server_addr: `127.0.0.${uniqueIpSuffix}`,
    server_port: 9100 + uniquePortOffset, // Unique port
    remote_addr: '192.168.10.0/24',
    snis: [`edge-${uniqueId}.example.com`] as string[],
    tls_passthrough: true,
    desc: `Stream route with optional fields - ${uniqueId}`,
    labels: {
      env: 'production',
      version: '2.0',
      region: 'us-west',
    },
  } as const;

  await uiFillStreamRouteRequiredFields(page, streamRouteData);

  // Fill upstream nodes manually
  await uiAddNode(page, { host: '127.0.0.11', port: 8081, weight: 100 });

  // Submit and land on detail page
  await streamRoutesPom.submitAdd(page);

  await streamRoutesPom.isDetailPage(page);

  // Verify initial values in detail view
  await uiCheckStreamRouteRequiredFields(page, streamRouteData);

  // Enter edit mode from detail page
  await streamRoutesPom.startEdit(page);
  await expect(page.getByRole('heading', { name: 'Edit Stream Route' })).toBeVisible();
  await uiCheckStreamRouteRequiredFields(page, streamRouteData);

  // Edit fields - update description, add a label, and modify server settings
  const updatedIpSuffix = (uniqueIpSuffix + 100) % 240 + 10;
  const updatedData = {
    server_addr: `127.0.0.${updatedIpSuffix}`,
    server_port: 9200 + uniquePortOffset, // Unique port
    remote_addr: '10.10.0.0/16',
    snis: [
      `edge-${uniqueId}.example.com`,
      `edge-updated-${uniqueId}.example.com`,
    ] as string[],
    tls_passthrough: false,
    desc: `Updated stream route with optional fields - ${uniqueId}`,
    labels: {
      ...streamRouteData.labels,
      updated: 'true',
    },
  } as const;

  await page
    .getByRole('textbox', { name: 'Server Address', exact: true })
    .fill(updatedData.server_addr);
  await page
    .getByLabel('Server Port', { exact: true })
    .fill(updatedData.server_port.toString());
  await page.getByRole('textbox', { name: 'Remote Address', exact: true }).fill(updatedData.remote_addr);
  await uiAddTag(page, 'SNIs', updatedData.snis[1]);
  await page.getByRole('switch', { name: 'TLS Passthrough' }).click();
  await page.getByLabel('Description').first().fill(updatedData.desc);
  await uiFillLabels(page, { 'updated': 'true' });


  await streamRoutesPom.save(page);
  await streamRoutesPom.isDetailPage(page);

  // Verify updated values from detail view
  await uiCheckStreamRouteRequiredFields(page, updatedData);

  // Navigate back to index and locate the updated row
  await streamRoutesPom.toIndex(page);
  const updatedRow = page
    .getByRole('row')
    .filter({ hasText: updatedData.server_addr });
  await expect(updatedRow).toBeVisible({ timeout: 10000 }); // Longer timeout for parallel tests

  // View detail page from the list to double-check values
  await updatedRow.getByRole('link').click();
  await streamRoutesPom.isDetailPage(page);
  await uiCheckStreamRouteRequiredFields(page, updatedData);

  // Delete from detail page
  await streamRoutesPom.startDelete(page);
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
  await page.waitForURL((url) => url.pathname.endsWith('/stream_routes'));

  await streamRoutesPom.isIndexPage(page);
  await expect(
    page.getByRole('row').filter({ hasText: updatedData.server_addr })
  ).toHaveCount(0);
});
