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

import { uiCheckLabels, uiFillLabels } from './labels';
import { uiChooseRef } from './ref';
import { uiAddTag, uiExpectTag } from './tags';
import { uiAddNode, uiNodeRow } from './upstreams-form';

export const uiFillStreamRouteRequiredFields = async (
  page: Page,
  data: Partial<APISIXType['StreamRoute']>
) => {
  if (data.server_addr) {
    await page
      .getByRole('textbox', { name: 'Server Address', exact: true })
      .fill(data.server_addr);
  }

  if (data.server_port) {
    await page
      .getByLabel('Server Port', { exact: true })
      .fill(data.server_port.toString());
  }

  if (data.remote_addr) {
    await page.getByRole('textbox', { name: 'Remote Address', exact: true }).fill(data.remote_addr);
  }

  for (const sni of data.snis ?? []) await uiAddTag(page, 'SNIs', sni);

  if (data.tls_passthrough !== undefined) {
    await page
      .getByRole('switch', { name: 'TLS Passthrough' })
      .setChecked(data.tls_passthrough);
  }

  if (data.desc) {
    await page.getByLabel('Description').first().fill(data.desc);
  }

  if (data.labels) await uiFillLabels(page, data.labels);
};

export const uiCheckStreamRouteRequiredFields = async (
  page: Page,
  data: Partial<APISIXType['StreamRoute']>
) => {
  if (data.server_addr) {
    await expect(page.getByRole('textbox', { name: 'Server Address', exact: true })).toHaveValue(
      data.server_addr
    );
  }

  if (data.server_port) {
    await expect(page.getByLabel('Server Port', { exact: true })).toHaveValue(
      data.server_port.toString()
    );
  }

  if (data.remote_addr) {
    await expect(page.getByRole('textbox', { name: 'Remote Address', exact: true })).toHaveValue(
      data.remote_addr
    );
  }

  for (const sni of data.snis ?? []) await uiExpectTag(page, 'SNIs', sni);

  if (data.tls_passthrough !== undefined) {
    await expect(
      page.getByRole('switch', { name: 'TLS Passthrough' })
    ).toBeChecked({ checked: data.tls_passthrough });
  }

  if (data.desc) {
    await expect(page.getByLabel('Description').first()).toHaveValue(data.desc);
  }

  if (data.labels) await uiCheckLabels(page, data.labels);
};

export const uiFillStreamRouteAllFields = async (
  page: Page,
  upstreamSection: Locator,
  data: Partial<APISIXType['StreamRoute']>
) => {
  // Fill basic fields
  await uiFillStreamRouteRequiredFields(page, {
    server_addr: data.server_addr,
    server_port: data.server_port,
    remote_addr: data.remote_addr,
    snis: data.snis,
    tls_passthrough: data.tls_passthrough,
    desc: data.desc,
    labels: data.labels,
  });

  // Fill upstream nodes
  for (const node of data.upstream?.nodes ?? []) {
    await uiAddNode(upstreamSection, node);
  }

  // Fill upstream retries
  if (data.upstream?.retries !== undefined) {
    await upstreamSection.getByLabel('Retries').fill(data.upstream.retries.toString());
  }

  // Fill upstream timeout
  if (data.upstream?.timeout) {
    if (data.upstream.timeout.connect !== undefined) {
      await upstreamSection
        .getByLabel('Connect', { exact: true })
        .fill(data.upstream.timeout.connect.toString());
    }
    if (data.upstream.timeout.send !== undefined) {
      await upstreamSection
        .getByLabel('Send', { exact: true })
        .fill(data.upstream.timeout.send.toString());
    }
    if (data.upstream.timeout.read !== undefined) {
      await upstreamSection
        .getByLabel('Read', { exact: true })
        .fill(data.upstream.timeout.read.toString());
    }
  }

  // Fill protocol fields
  if (data.protocol?.name) {
    await page.getByLabel('Protocol Name').fill(data.protocol.name);
  }

  if (data.protocol?.superior_id) {
    await uiChooseRef(page, 'Superior ID', data.protocol.superior_id);
  }
};

export const uiCheckStreamRouteAllFields = async (
  page: Page,
  upstreamSection: Locator,
  data: Partial<APISIXType['StreamRoute']>
) => {
  // Check basic fields
  await uiCheckStreamRouteRequiredFields(page, {
    server_addr: data.server_addr,
    server_port: data.server_port,
    remote_addr: data.remote_addr,
    snis: data.snis,
    tls_passthrough: data.tls_passthrough,
    desc: data.desc,
    labels: data.labels,
  });

  // Check upstream nodes
  for (const node of data.upstream?.nodes ?? []) {
    await expect(uiNodeRow(upstreamSection, node.host)).toBeVisible();
  }

  // Check upstream retries
  if (data.upstream?.retries !== undefined) {
    await expect(upstreamSection.getByLabel('Retries')).toHaveValue(
      data.upstream.retries.toString()
    );
  }

  // Check upstream timeout
  if (data.upstream?.timeout) {
    if (data.upstream.timeout.connect !== undefined) {
      await expect(
        upstreamSection.getByLabel('Connect', { exact: true })
      ).toHaveValue(data.upstream.timeout.connect.toString());
    }
    if (data.upstream.timeout.send !== undefined) {
      await expect(
        upstreamSection.getByLabel('Send', { exact: true })
      ).toHaveValue(data.upstream.timeout.send.toString());
    }
    if (data.upstream.timeout.read !== undefined) {
      await expect(
        upstreamSection.getByLabel('Read', { exact: true })
      ).toHaveValue(data.upstream.timeout.read.toString());
    }
  }

  // Check protocol fields
  if (data.protocol?.name) {
    await expect(page.getByLabel('Protocol Name')).toHaveValue(
      data.protocol.name
    );
  }

  if (data.protocol?.superior_id) {
    await expect(
      page.getByRole('combobox', { name: 'Superior ID' })
    ).toContainText(data.protocol.superior_id);
  }
};
