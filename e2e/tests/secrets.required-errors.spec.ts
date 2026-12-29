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
import { secretsPom } from '@e2e/pom/secrets';
import { test } from '@e2e/utils/test';
import { expect } from '@playwright/test';

test('required fields show no error until touched, and submitting shows them all', async ({
  page,
}) => {
  await secretsPom.toIndex(page);
  await secretsPom.getAddSecretBtn(page).click();
  await secretsPom.isAddPage(page);

  const required = ['URI', 'Prefix', 'Token'].map((label) =>
    page.getByLabel(label, { exact: true })
  );

  // Nothing is touched yet, so no field is marked invalid.
  for (const field of required) {
    await expect(field).toBeVisible();
    await expect(field).not.toHaveAttribute('aria-invalid', 'true');
  }

  await page.getByRole('button', { name: 'Add', exact: true }).click();

  // All three required fields of the vault manager are marked invalid, and
  // the form stays on the add page.
  for (const field of required) {
    await expect(field).toHaveAttribute('aria-invalid', 'true');
  }
  await secretsPom.isAddPage(page);
});
