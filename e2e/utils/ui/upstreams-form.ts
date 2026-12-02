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

import { uiEnableSection } from '../../pom/form';
import { genTLS } from '../common';
import type { Test } from '../test';
import { uiEnsureSettingsClosed, uiFillHTTPStatuses } from '.';

const pageOf = (ctx: Page | Locator): Page =>
  typeof (ctx as Locator).page === 'function'
    ? (ctx as Locator).page()
    : (ctx as Page);

/** Opens a select of the form and picks an option. */
export async function uiSelectOption(
  ctx: Page | Locator,
  label: string,
  option: string
) {
  await ctx.getByRole('combobox', { name: label, exact: true }).click();
  await pageOf(ctx)
    .getByRole('option', { name: option, exact: true })
    .click();
}

/** The rows that hold a node in an editable table of nodes. */
const uiNodeRows = (ctx: Page | Locator) =>
  ctx
    .getByRole('group', { name: 'Nodes' })
    .getByRole('row')
    .filter({ has: pageOf(ctx).getByLabel('Host', { exact: true }) });

/** Adds a node and fills the cells that are given. */
export async function uiAddNode(
  ctx: Page | Locator,
  node: { host: string; port?: number; weight?: number; priority?: number }
) {
  const rows = uiNodeRows(ctx);
  const before = await rows.count();
  await ctx.getByRole('button', { name: 'Add a Node' }).click();
  await expect(rows).toHaveCount(before + 1);
  const row = rows.last();
  await row.getByLabel('Host', { exact: true }).fill(node.host);
  for (const [cell, value] of [
    ['Port', node.port],
    ['Weight', node.weight],
    ['Priority', node.priority],
  ] as const) {
    if (value !== undefined) {
      await row.getByLabel(cell, { exact: true }).fill(String(value));
    }
  }
  return row;
}

/**
 * Fill the upstream form with the required fields. The second node that is
 * added is removed again, to cover the removal of a row.
 */
export async function uiFillUpstreamRequiredFields(
  ctx: Page | Locator,
  upstream: Partial<APISIXType['Upstream']>
) {
  await ctx.getByLabel('Name', { exact: true }).fill(upstream.name);
  const nodes = ctx.getByRole('group', { name: 'Nodes' });
  await expect(nodes.getByText('No Data')).toBeVisible();

  await uiAddNode(ctx, { host: upstream.nodes[1].host });
  await uiAddNode(ctx, { host: upstream.nodes[0].host });
  await uiAddNode(ctx, { host: 'to-be-removed.example.com' });
  const rows = uiNodeRows(ctx);
  await expect(rows).toHaveCount(3);
  await rows.last().getByRole('button', { name: 'Delete' }).click();
  await expect(rows).toHaveCount(2);
}

export async function uiCheckUpstreamRequiredFields(
  ctx: Page | Locator,
  upstream: Partial<APISIXType['Upstream']>
) {
  const name = ctx.getByLabel('Name', { exact: true });
  await expect(name).toHaveValue(upstream.name);
  const nodes = ctx.getByRole('group', { name: 'Nodes' });
  await expect(
    nodes.getByRole('cell', { name: upstream.nodes[1].host })
  ).toBeVisible();
  await expect(
    nodes.getByRole('cell', { name: upstream.nodes[0].host })
  ).toBeVisible();
}

export async function uiFillUpstreamAllFields(
  test: Test,
  ctx: Page | Locator,
  upstream: Partial<APISIXType['Upstream']> = {}
) {
  const page = pageOf(ctx);
  await uiEnsureSettingsClosed(page);

  await test.step('fill in required fields', async () => {
    await ctx.getByLabel('Name', { exact: true }).fill(upstream.name);
    await ctx.getByLabel('Description').fill(upstream.desc);
    await uiAddNode(ctx, {
      host: 'node1.example.com',
      port: 8080,
      weight: 10,
      priority: 1,
    });
    await uiAddNode(ctx, {
      host: 'node2.example.com',
      port: 8081,
      weight: 5,
      priority: 2,
    });
  });

  await test.step('fill in all optional fields', async () => {
    await uiSelectOption(ctx, 'Type', 'chash');
    await uiSelectOption(ctx, 'Hash On', 'header');
    await ctx.getByLabel('Key', { exact: true }).fill('X-Custom-Header');
    await uiSelectOption(ctx, 'Scheme', 'https');
    await ctx.getByLabel('Retries').fill('5');
    await ctx.getByLabel('Retry Timeout').fill('6');
    await uiSelectOption(ctx, 'Pass Host', 'rewrite');
    await ctx.getByLabel('Upstream Host').fill('custom.upstream.host');

    await uiEnableSection(ctx, 'Timeout');
    const timeout = ctx.getByRole('group', { name: 'Timeout' });
    await timeout.getByLabel('Connect').fill('3');
    await timeout.getByLabel('Send').fill('3');
    await timeout.getByLabel('Read').fill('3');

    await uiEnableSection(ctx, 'Keepalive Pool');
    const keepalive = ctx.getByRole('group', { name: 'Keepalive Pool' });
    await keepalive.getByLabel('Size').fill('320');
    await keepalive.getByLabel('Idle Timeout').fill('60');
    await keepalive.getByLabel('Requests').fill('1000');

    const tlsSection = ctx.getByRole('group', { name: 'TLS' });
    const tls = await genTLS();
    await uiEnableSection(tlsSection, 'Client Cert Key Pair');
    await tlsSection
      .getByRole('textbox', { name: 'Client Cert', exact: true })
      .fill(tls.cert);
    await tlsSection
      .getByRole('textbox', { name: 'Client Key', exact: true })
      .fill(tls.key);
    await tlsSection.getByRole('switch', { name: 'Verify' }).click();

    const health = ctx.getByRole('group', { name: 'Health Check' });
    await health.getByRole('switch', { name: 'Health Check' }).click();

    const active = health.getByRole('group', { name: 'Active' });
    await uiSelectOption(active, 'Type', 'http');
    await active.getByLabel('Timeout', { exact: true }).fill('5');
    await active.getByLabel('Concurrency', { exact: true }).fill('2');
    await active.getByLabel('Host', { exact: true }).fill('health.example.com');
    await active.getByLabel('Port', { exact: true }).fill('8888');
    await active.getByLabel('HTTP Path', { exact: true }).fill('/health');

    const activeUnhealthy = active.getByRole('group', { name: 'Unhealthy' });
    await activeUnhealthy.getByLabel('Interval').fill('1');
    await activeUnhealthy.getByLabel('HTTP Failures').fill('3');
    await activeUnhealthy.getByLabel('TCP Failures').fill('3');
    await activeUnhealthy.getByLabel('Timeouts').fill('3');
    await uiFillHTTPStatuses(
      activeUnhealthy.getByLabel('HTTP Statuses'),
      '429',
      '500',
      '503'
    );

    await health.getByRole('switch', { name: 'Passive' }).click();
    const passive = health.getByRole('group', { name: 'Passive' });
    await uiSelectOption(passive, 'Type', 'http');
    const passiveUnhealthy = passive.getByRole('group', { name: 'Unhealthy' });
    await passiveUnhealthy.getByLabel('HTTP Failures').fill('3');
    await passiveUnhealthy.getByLabel('TCP Failures').fill('3');
    await passiveUnhealthy.getByLabel('Timeouts').fill('3');
    await uiFillHTTPStatuses(passiveUnhealthy.getByLabel('HTTP Statuses'), '500');
  });
}

export async function uiCheckUpstreamAllFields(
  ctx: Page | Locator,
  upstream: Partial<APISIXType['Upstream']>
) {
  const name = ctx.getByLabel('Name', { exact: true });
  await expect(name).toHaveValue(upstream.name);
  const desc = ctx.getByLabel('Description');
  await expect(desc).toHaveValue(upstream.desc);
  await expect(desc).toBeDisabled();

  const nodes = ctx.getByRole('group', { name: 'Nodes' });
  for (const [host, port, weight, priority] of [
    ['node1.example.com', '8080', '10', '1'],
    ['node2.example.com', '8081', '5', '2'],
  ]) {
    const row = nodes.getByRole('row').filter({ hasText: host });
    await expect(row.getByRole('cell').nth(1)).toHaveText(port);
    await expect(row.getByRole('cell').nth(2)).toHaveText(weight);
    await expect(row.getByRole('cell').nth(3)).toHaveText(priority);
  }

  const select = async (scope: Locator, label: string, value: string) => {
    const field = scope.getByRole('combobox', { name: label, exact: true });
    await expect(field).toContainText(value);
    await expect(field).toBeDisabled();
  };
  const lb = ctx.getByRole('group', { name: 'Load Balancing' });
  await select(lb, 'Type', 'chash');
  await select(lb, 'Hash On', 'header');
  await expect(lb.getByLabel('Key', { exact: true })).toHaveValue(
    'X-Custom-Header'
  );
  await select(ctx, 'Scheme', 'https');
  await expect(ctx.getByLabel('Retries')).toHaveValue('5');
  await expect(ctx.getByLabel('Retry Timeout')).toHaveValue('6');
  await select(ctx.getByRole('group', { name: 'Pass Host' }), 'Pass Host', 'rewrite');
  await expect(ctx.getByLabel('Upstream Host')).toHaveValue(
    'custom.upstream.host'
  );

  const timeout = ctx.getByRole('group', { name: 'Timeout' });
  for (const label of ['Connect', 'Send', 'Read']) {
    await expect(timeout.getByLabel(label)).toHaveValue('3');
  }
  const keepalive = ctx.getByRole('group', { name: 'Keepalive Pool' });
  await expect(keepalive.getByLabel('Size')).toHaveValue('320');
  await expect(keepalive.getByLabel('Idle Timeout')).toHaveValue('60');
  await expect(keepalive.getByLabel('Requests')).toHaveValue('1000');

  const tls = ctx.getByRole('group', { name: 'TLS' });
  await expect(tls.getByRole('switch', { name: 'Verify' })).toBeChecked();

  const health = ctx.getByRole('group', { name: 'Health Check' });
  await expect(health.getByRole('switch', { name: 'Health Check' })).toBeChecked();
  const active = health.getByRole('group', { name: 'Active' });
  const passive = health.getByRole('group', { name: 'Passive' });
  await expect(active).toBeVisible();
  await expect(passive).toBeVisible();
  await select(active, 'Type', 'http');
  await expect(active.getByLabel('Timeout', { exact: true })).toHaveValue('5');
  await expect(active.getByLabel('Concurrency')).toHaveValue('2');
  await expect(active.getByLabel('Host', { exact: true })).toHaveValue(
    'health.example.com'
  );
  await expect(active.getByLabel('Port', { exact: true })).toHaveValue('8888');
  await expect(active.getByLabel('HTTP Path')).toHaveValue('/health');
  const activeUnhealthy = active.getByRole('group', { name: 'Unhealthy' });
  await expect(activeUnhealthy.getByLabel('HTTP Failures')).toHaveValue('3');
  await expect(activeUnhealthy.getByText('429')).toBeVisible();
  await expect(activeUnhealthy.getByText('503')).toBeVisible();
  const passiveUnhealthy = passive.getByRole('group', { name: 'Unhealthy' });
  await expect(passiveUnhealthy.getByLabel('Timeouts')).toHaveValue('3');
  await expect(passiveUnhealthy.getByText('500')).toBeVisible();
}
