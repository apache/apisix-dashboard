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
import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';

import type { APISIXType } from '@/types/schema/apisix';

import type { Test } from '../test';
import { uiCheckLabels, uiFillLabels } from './labels';
import { uiAddNode, uiNodeRow } from './upstreams-form';

/**
 * Fill the service form with required fields
 * Note: Services have no strictly required fields, but name is commonly used
 */
export async function uiFillServiceRequiredFields(
  ctx: Page | Locator,
  service: Partial<APISIXType['Service']>
) {
  // Fill in the Service Name field (not the upstream name)
  // Use a more specific selector to avoid conflicts with upstream.name
  const nameField = (ctx as Page).getByRole('textbox', { name: 'Name' }).first();
  await nameField.fill(service.name);
}

export async function uiCheckServiceRequiredFields(
  ctx: Page | Locator,
  service: Partial<APISIXType['Service']>
) {
  // Verify the service name (not the upstream name)
  const name = (ctx as Page).getByRole('textbox', { name: 'Name' }).first();
  await expect(name).toHaveValue(service.name);
}

export async function uiFillServiceAllFields(
  test: Test,
  ctx: Page | Locator,
  service: Partial<APISIXType['Service']>
) {
  await test.step('fill in basic fields', async () => {
    // 1. Name - use first() to get service name, not upstream name
    await (ctx as Page).getByRole('textbox', { name: 'Name' }).first().fill(service.name);

    // 2. Description - use first() to get service description, not upstream description
    await ctx.getByLabel('Description').first().fill(service.desc);

    // 3. Labels of the service, which come before those of its upstream
    await uiFillLabels(ctx, { env: 'production', version: 'v1' });
  });

  await test.step('fill in upstream configuration', async () => {
    await uiAddNode(ctx, {
      host: 'service-node1.example.com',
      port: 8080,
      weight: 100,
    });
    await uiAddNode(ctx, {
      host: 'service-node2.example.com',
      port: 8081,
      weight: 50,
    });
  });

  await test.step('fill in additional fields', async () => {
    // 5. Enable WebSocket
    const websocketSwitch = ctx.getByRole('switch', {
      name: 'Enable WebSocket',
    });
    await websocketSwitch.click();
    await expect(websocketSwitch).toBeChecked();

    // 6. Hosts
    const hostsField = ctx.getByRole('combobox', { name: 'Hosts' });
    await expect(hostsField).toBeEnabled();
    await hostsField.click();
    await hostsField.fill('api.example.com');
    await hostsField.press('Enter');
    await hostsField.fill('www.example.com');
    await hostsField.press('Enter');
    await expect(hostsField).toHaveValue('');
  });
}

export async function uiCheckServiceAllFields(
  ctx: Page | Locator,
  service: Partial<APISIXType['Service']>
) {
  // Verify basic information - use first() to get service name, not upstream name
  const name = (ctx as Page).getByRole('textbox', { name: 'Name' }).first();
  await expect(name).toHaveValue(service.name);

  const descriptionField = ctx.getByLabel('Description').first();
  await expect(descriptionField).toHaveValue(service.desc);

  await uiCheckLabels(ctx, { env: 'production', version: 'v1' });

  // Verify WebSocket is enabled
  const websocketSwitch = ctx.getByRole('switch', {
    name: 'Enable WebSocket',
  });
  await expect(websocketSwitch).toBeChecked();

  // Verify hosts
  await expect(ctx.getByText('api.example.com')).toBeVisible();
  await expect(ctx.getByText('www.example.com')).toBeVisible();
}

/** The nodes of `uiFillServiceAllFields`, on the upstream tab of a service. */
export async function uiCheckServiceNodes(ctx: Page | Locator) {
  // Verify upstream nodes
  const upstreamSection = ctx.getByRole('group', { name: 'Upstream' }).first();
  for (const [host, port, weight] of [
    ['service-node1.example.com', '8080', '100'],
    ['service-node2.example.com', '8081', '50'],
  ]) {
    const row = uiNodeRow(upstreamSection, host);
    await expect(row.getByRole('cell').nth(1)).toHaveText(port);
    await expect(row.getByRole('cell').nth(2)).toHaveText(weight);
  }
}
