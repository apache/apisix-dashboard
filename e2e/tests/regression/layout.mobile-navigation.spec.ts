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
import { routesPom } from '@e2e/pom/routes';
import { test } from '@e2e/utils/test';
import { expect } from '@playwright/test';

// Below the md width the navigation is hidden until the toggle in the header
// opens it, and the Docs control sheds its label.

test.use({ viewport: { width: 600, height: 800 } });

test('the navigation toggle opens and closes the navigation on a small screen', async ({
  page,
}) => {
  await routesPom.toIndex(page);
  await routesPom.isIndexPage(page);

  const nav = page.getByRole('navigation');
  await expect(nav).toBeHidden();

  const toggle = page.getByRole('button', { name: 'Toggle navigation' });
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');

  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(nav.getByRole('link', { name: 'Services', exact: true })).toBeVisible();

  await toggle.click();
  await expect(nav).toBeHidden();
});

test('the Docs link keeps its name when only its icon is shown', async ({
  page,
}) => {
  await routesPom.toIndex(page);
  await routesPom.isIndexPage(page);

  await expect(page.getByRole('link', { name: 'Docs' })).toBeVisible();
});
