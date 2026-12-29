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
import {
  uiFillLabels,
  uiReadLabels,
} from '@e2e/utils/ui/labels';
import { expect } from '@playwright/test';

test.describe('the labels field', () => {
  test.beforeEach(async ({ page }) => {
    await pluginConfigsPom.toAdd(page);
    await pluginConfigsPom.isAddPage(page);
  });

  test('adds a row for every label', async ({ page }) => {
    await uiFillLabels(page, { a: '1', b: '2' });
    await expect.poll(() => uiReadLabels(page)).toEqual(['a:1', 'b:2']);
  });

  test('reports a row without a value', async ({ page }) => {
    await uiFillLabels(page, { bad: '' });
    await expect(page.getByRole('alert')).toHaveText(
      'Key and value are required'
    );
  });

  test('reports a key that is used twice', async ({ page }) => {
    await uiFillLabels(page, { a: '1' });
    await uiFillLabels(page, { a: '2' });
    await expect(page.getByRole('alert')).toHaveText('This key is used twice');
  });

  test('removes a row', async ({ page }) => {
    await uiFillLabels(page, { a: '1', b: '2' });
    await page.getByRole('button', { name: 'Remove label 1' }).click();
    await expect.poll(() => uiReadLabels(page)).toEqual(['b:2']);
  });
});
