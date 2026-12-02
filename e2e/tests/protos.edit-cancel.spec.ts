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
import { protosPom } from '@e2e/pom/protos';
import { e2eReq } from '@e2e/utils/req';
import { test } from '@e2e/utils/test';
import { uiGoto } from '@e2e/utils/ui';
import { expect } from '@playwright/test';

import { API_PROTOS } from '@/config/constant';

const original = 'syntax = "proto3";\npackage edit_cancel;';
let protoId: string;

test.describe('cancelling the edit mode of a proto', () => {
  test.beforeAll(async () => {
    protoId = `edit-cancel-${Date.now()}`;
    await e2eReq.put(`${API_PROTOS}/${protoId}`, { content: original });
  });

  test.beforeEach(async ({ page }) => {
    await uiGoto(page, '/protos/detail/$id', { id: protoId });
    await protosPom.isDetailPage(page);
    await page.getByRole('button', { name: 'Edit' }).click();
  });

  test.afterAll(async () => {
    await e2eReq.delete(`${API_PROTOS}/${protoId}`).catch(() => {
      // already removed
    });
  });

  test('asks nothing when nothing was changed', async ({ page }) => {
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(
      page.getByRole('dialog', { name: 'Unsaved Changes' })
    ).toBeHidden();
    await expect(page.getByRole('button', { name: 'Edit' })).toBeVisible();
  });

  test('keeps the edit and the changes when the discard is declined', async ({
    page,
  }) => {
    const content = page.getByLabel('Content', { exact: true });
    await content.fill('changed');
    await page.getByRole('button', { name: 'Cancel' }).click();

    const confirmDialog = page.getByRole('dialog', { name: 'Unsaved Changes' });
    await expect(confirmDialog).toBeVisible();
    await confirmDialog.getByRole('button', { name: 'Cancel' }).click();

    await expect(confirmDialog).toBeHidden();
    await expect(content).toHaveValue('changed');
    await expect(page.getByRole('button', { name: 'Save' })).toBeVisible();
  });

  test('restores the saved content when the discard is confirmed', async ({
    page,
  }) => {
    const writes: string[] = [];
    page.on('request', (r) => {
      if (r.method() !== 'GET') writes.push(`${r.method()} ${r.url()}`);
    });
    const content = page.getByLabel('Content', { exact: true });
    await content.fill('changed');
    await page.getByRole('button', { name: 'Cancel' }).click();

    const confirmDialog = page.getByRole('dialog', { name: 'Unsaved Changes' });
    await confirmDialog.getByRole('button', { name: 'Discard Changes' }).click();

    await expect(page.getByRole('button', { name: 'Edit' })).toBeVisible();
    await expect(content).toHaveValue(original);

    // Nothing was written, and the stored content is untouched.
    expect(writes).toStrictEqual([]);
    const stored = await e2eReq.get<unknown, { value: { content: string } }>(
      `${API_PROTOS}/${protoId}`
    );
    expect(stored.data.value.content).toBe(original);
  });
});
