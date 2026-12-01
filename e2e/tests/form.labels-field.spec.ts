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
import { pluginConfigsPom } from '@e2e/pom/plugin_configs';
import { test } from '@e2e/utils/test';
import { expect } from '@playwright/test';

test.describe('the labels field', () => {
  test.beforeEach(async ({ page }) => {
    await pluginConfigsPom.toAdd(page);
    await pluginConfigsPom.isAddPage(page);
  });

  test('adds every label of a comma separated text', async ({ page }) => {
    const input = page.getByPlaceholder('key:value');
    await input.fill('a:1,b:2,c:3,');

    for (const tag of ['a:1', 'b:2', 'c:3']) {
      await expect(
        page.getByRole('button', { name: `Remove ${tag}` })
      ).toBeVisible();
    }
    await expect(input).toHaveValue('');
  });

  test('keeps a text that is not key:value and reports it', async ({
    page,
  }) => {
    const input = page.getByPlaceholder('key:value');
    await input.fill('good:1,bad,');

    await expect(page.getByRole('button', { name: 'Remove good:1' })).toBeVisible();
    await expect(input).toHaveValue('bad');
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByRole('alert')).toBeVisible();
  });

  test('ignores a label that already exists', async ({ page }) => {
    const input = page.getByPlaceholder('key:value');
    await input.fill('a:1');
    await input.press('Enter');
    await input.fill('a:1');
    await input.press('Enter');

    await expect(page.getByRole('button', { name: 'Remove a:1' })).toHaveCount(1);
  });
});
