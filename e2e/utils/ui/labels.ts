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

/** The rows of the first group of labels in the context. */
const uiLabelsGroup = (ctx: Page | Locator) =>
  ctx.getByRole('group', { name: 'Labels', exact: true }).first();

const keyInputs = (group: Locator) =>
  group.getByRole('textbox', { name: /^Label key \d+$/ });

/** The labels of the rows, written as `key:value`. */
export async function uiReadLabels(ctx: Page | Locator) {
  const group = uiLabelsGroup(ctx);
  const labels: string[] = [];
  const count = await keyInputs(group).count();
  for (let n = 1; n <= count; n++) {
    const key = await group
      .getByRole('textbox', { name: `Label key ${n}`, exact: true })
      .inputValue();
    const value = await group
      .getByRole('textbox', { name: `Label value ${n}`, exact: true })
      .inputValue();
    labels.push(`${key}:${value}`);
  }
  return labels;
}

export async function uiFillLabels(
  ctx: Page | Locator,
  labels: Record<string, string>
) {
  const group = uiLabelsGroup(ctx);
  for (const [key, value] of Object.entries(labels)) {
    const n = (await keyInputs(group).count()) + 1;
    await group.getByRole('button', { name: 'Add label' }).click();
    await group
      .getByRole('textbox', { name: `Label key ${n}`, exact: true })
      .fill(key);
    await group
      .getByRole('textbox', { name: `Label value ${n}`, exact: true })
      .fill(value);
  }
}

export async function uiRemoveLabels(ctx: Page | Locator) {
  const group = uiLabelsGroup(ctx);
  const remove = group.getByRole('button', { name: /^Remove label \d+$/ });
  while ((await remove.count()) > 0) await remove.first().click();
}

export async function uiCheckLabels(
  ctx: Page | Locator,
  labels: Record<string, string>
) {
  for (const [key, value] of Object.entries(labels)) {
    await expect.poll(() => uiReadLabels(ctx)).toContain(`${key}:${value}`);
  }
}

export async function uiAddSingleLabel(
  ctx: Page | Locator,
  key: string,
  value: string
) {
  await uiFillLabels(ctx, { [key]: value });
}

export async function uiCheckSingleLabel(
  ctx: Page | Locator,
  key: string,
  value: string
) {
  await uiCheckLabels(ctx, { [key]: value });
}
