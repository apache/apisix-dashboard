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

/** The table of the nodes of an upstream. */
export const uiNodesTable = (ctx: Page | Locator) =>
  ctx
    .getByRole('table')
    .filter({
      has: pageOf(ctx).getByRole('columnheader', { name: 'Weight' }),
    })
    .first();

/** The rows of the nodes of the priority that is shown. */
export const uiNodeRows = (ctx: Page | Locator) =>
  uiNodesTable(ctx)
    .getByRole('row')
    .filter({ has: pageOf(ctx).getByRole('button', { name: 'Edit' }) });

export const uiNodeRow = (ctx: Page | Locator, host: string) =>
  uiNodeRows(ctx).filter({
    has: pageOf(ctx).getByRole('cell', { name: host, exact: true }),
  });

/** Shows the nodes of a priority. */
export const uiShowPriority = (ctx: Page | Locator, priority: number) =>
  ctx
    .getByRole('tab', { name: new RegExp(`^Priority ${priority}\\b`) })
    .first()
    .click();

type NodeCells = {
  host?: string;
  port?: number;
  weight?: number;
  priority?: number;
};

const sendNodeDialog = async (
  dialog: Locator,
  node: NodeCells,
  confirm: 'Add' | 'Save'
) => {
  for (const [cell, value] of [
    ['Priority', node.priority],
    ['Host', node.host],
    ['Port', node.port],
    ['Weight', node.weight],
  ] as const) {
    if (value !== undefined) {
      await dialog
        .getByRole('textbox', { name: cell, exact: true })
        .fill(String(value));
    }
  }
  await dialog.getByRole('button', { name: confirm, exact: true }).click();
};

const fillNodeDialog = async (...args: Parameters<typeof sendNodeDialog>) => {
  await sendNodeDialog(...args);
  await expect(args[0]).toBeHidden();
};

/** Tries to add a node, and gives back the dialog, which may have refused it. */
export async function uiTryAddNode(ctx: Page | Locator, node: NodeCells) {
  await ctx.getByRole('button', { name: 'Add a Node' }).first().click();
  const dialog = pageOf(ctx).getByRole('dialog', { name: 'Add a Node' });
  await sendNodeDialog(dialog, node, 'Add');
  return dialog;
}

/** Adds a node in its dialog, and gives back its row. */
export async function uiAddNode(
  ctx: Page | Locator,
  node: NodeCells & { host: string }
) {
  await ctx.getByRole('button', { name: 'Add a Node' }).first().click();
  const dialog = pageOf(ctx).getByRole('dialog', { name: 'Add a Node' });
  await fillNodeDialog(dialog, node, 'Add');
  return uiNodeRow(ctx, node.host);
}

/** Changes the cells that are given of the node with this host. */
export async function uiEditNode(
  ctx: Page | Locator,
  host: string,
  changes: NodeCells
) {
  await uiNodeRow(ctx, host).getByRole('button', { name: 'Edit' }).click();
  const dialog = pageOf(ctx).getByRole('dialog', { name: 'Edit Node' });
  await fillNodeDialog(dialog, changes, 'Save');
}

export async function uiDeleteNode(ctx: Page | Locator, host: string) {
  const row = uiNodeRow(ctx, host);
  await row.getByRole('button', { name: `Actions for ${host}` }).click();
  await pageOf(ctx).getByRole('menuitem', { name: 'Delete' }).click();
  await expect(row).toHaveCount(0);
}

export async function uiFillUpstreamRequiredFields(
  ctx: Page | Locator,
  upstream: Partial<APISIXType['Upstream']>
) {
  await ctx.getByRole('textbox', { name: 'Name', exact: true }).fill(upstream.name);
  await expect(uiNodesTable(ctx).getByText('No Data')).toBeVisible();

  await uiAddNode(ctx, { host: upstream.nodes[1].host });
  await uiAddNode(ctx, { host: upstream.nodes[0].host });
  await uiAddNode(ctx, { host: 'to-be-removed.example.com' });
  const rows = uiNodeRows(ctx);
  await expect(rows).toHaveCount(3);
  await uiDeleteNode(ctx, 'to-be-removed.example.com');
  await expect(rows).toHaveCount(2);
}

export async function uiCheckUpstreamRequiredFields(
  ctx: Page | Locator,
  upstream: Partial<APISIXType['Upstream']>
) {
  const name = ctx.getByRole('textbox', { name: 'Name', exact: true });
  await expect(name).toHaveValue(upstream.name);
  await expect(uiNodeRow(ctx, upstream.nodes[1].host)).toBeVisible();
  await expect(uiNodeRow(ctx, upstream.nodes[0].host)).toBeVisible();
}

export async function uiFillUpstreamAllFields(
  test: Test,
  ctx: Page | Locator,
  upstream: Partial<APISIXType['Upstream']> = {}
) {
  const page = pageOf(ctx);
  await uiEnsureSettingsClosed(page);

  await test.step('fill in required fields', async () => {
    await ctx.getByRole('textbox', { name: 'Name', exact: true }).fill(upstream.name);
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
    await ctx.getByRole('textbox', { name: 'Key', exact: true }).fill('X-Custom-Header');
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
    await health.getByRole('switch', { name: 'Health Checks' }).click();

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
  const name = ctx.getByRole('textbox', { name: 'Name', exact: true });
  await expect(name).toHaveValue(upstream.name);
  const desc = ctx.getByLabel('Description');
  await expect(desc).toHaveValue(upstream.desc);

  for (const { host, port, weight, priority } of [
    { host: 'node1.example.com', port: '8080', weight: '10', priority: 1 },
    { host: 'node2.example.com', port: '8081', weight: '5', priority: 2 },
  ]) {
    await uiShowPriority(ctx, priority);
    const row = uiNodeRow(ctx, host);
    await expect(row.getByRole('cell').nth(1)).toHaveText(port);
    await expect(row.getByRole('cell').nth(2)).toHaveText(weight);
  }

  const select = async (
    scope: Page | Locator,
    label: string,
    value: string
  ) => {
    const field = scope.getByRole('combobox', { name: label, exact: true });
    await expect(field).toContainText(value);
  };
  const lb = ctx.getByRole('group', { name: 'Load Balancing' });
  await select(lb, 'Type', 'chash');
  await select(lb, 'Hash On', 'header');
  await expect(lb.getByRole('textbox', { name: 'Key', exact: true })).toHaveValue(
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
  await expect(health.getByRole('switch', { name: 'Health Checks' })).toBeChecked();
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
