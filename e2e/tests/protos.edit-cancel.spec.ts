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
import { expect } from '@playwright/test';

import { API_PROTOS } from '@/config/constant';

const original = 'syntax = "proto3";\npackage edit_cancel;';
let protoId: string;

test.describe('cancelling the edit of a proto', () => {
  test.beforeAll(async () => {
    protoId = `edit-cancel-${Date.now()}`;
    await e2eReq.put(`${API_PROTOS}/${protoId}`, { content: original });
  });

  test.beforeEach(async ({ page }) => {
    await protosPom.toDetail(page, protoId);
    await protosPom.isDetailPage(page);
  });

  test.afterAll(async () => {
    await e2eReq.delete(`${API_PROTOS}/${protoId}`).catch(() => {
      // already removed
    });
  });

  test('asks nothing when nothing was changed', async ({ page }) => {
    await protosPom.cancel(page);
    await expect(page.getByRole('dialog')).toBeHidden();
    await protosPom.isIndexPage(page);
  });

  test('keeps the edit and the changes when the discard is declined', async ({
    page,
  }) => {
    const content = page.getByLabel('Content', { exact: true });
    await content.fill('changed');
    await protosPom.cancel(page);

    const confirmDialog = page.getByRole('dialog', { name: 'Unsaved Changes' });
    await expect(confirmDialog).toBeVisible();
    await confirmDialog.getByRole('button', { name: 'Cancel' }).click();

    await expect(confirmDialog).toBeHidden();
    await expect(content).toHaveValue('changed');
    await expect(protosPom.getSaveBtn(page)).toBeVisible();
  });

  test('writes nothing when the discard is confirmed', async ({ page }) => {
    const writes: string[] = [];
    page.on('request', (r) => {
      if (r.method() !== 'GET') writes.push(`${r.method()} ${r.url()}`);
    });
    await page.getByLabel('Content', { exact: true }).fill('changed');
    await protosPom.cancel(page);

    const confirmDialog = page.getByRole('dialog', { name: 'Unsaved Changes' });
    await confirmDialog.getByRole('button', { name: 'Discard Changes' }).click();
    await protosPom.isIndexPage(page);

    // Nothing was written, and the stored content is untouched.
    expect(writes).toStrictEqual([]);
    const stored = await e2eReq.get<unknown, { value: { content: string } }>(
      `${API_PROTOS}/${protoId}`
    );
    expect(stored.data.value.content).toBe(original);
  });
});
