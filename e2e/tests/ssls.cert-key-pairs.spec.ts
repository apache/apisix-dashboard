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

// The extra certificates and keys of an SSL are two parallel lists. Removing
// a pair must remove the same position from both, or a certificate would be
// stored with the key of another one.

import { sslsPom } from '@e2e/pom/ssls';
import { genTLS, randomId } from '@e2e/utils/common';
import { e2eReq } from '@e2e/utils/req';
import { test } from '@e2e/utils/test';
import { uiHasToastMsg } from '@e2e/utils/ui';
import { expect } from '@playwright/test';

import { deleteAllSSLs, getSSLListReq } from '@/apis/ssls';

test.beforeAll(async () => {
  await deleteAllSSLs(e2eReq);
});

test.afterAll(async () => {
  await deleteAllSSLs(e2eReq);
});

test('removing a pair keeps certificates and keys aligned', async ({
  page,
}) => {
  const main = await genTLS();
  const second = await genTLS();
  const third = await genTLS();
  const sni = `${randomId('cert-pairs')}.example.com`;

  await sslsPom.toAdd(page);
  await sslsPom.isAddPage(page);

  await page.getByRole('textbox', { name: 'Certificate 1' }).fill(main.cert);
  await page.getByRole('textbox', { name: 'Private Key 1' }).fill(main.key);
  const snis = page.getByRole('textbox', { name: 'SNIs' });
  await snis.fill(sni);
  await snis.press('Enter');

  // Two extra pairs, then the first of them is removed again.
  await page.getByRole('button', { name: 'Add a pair' }).click();
  await page.getByRole('textbox', { name: 'Certificate 2' }).fill(second.cert);
  await page.getByRole('textbox', { name: 'Private Key 2' }).fill(second.key);
  await page.getByRole('button', { name: 'Add a pair' }).click();
  await page.getByRole('textbox', { name: 'Certificate 3' }).fill(third.cert);
  await page.getByRole('textbox', { name: 'Private Key 3' }).fill(third.key);

  await page.getByRole('button', { name: 'Delete the pair' }).first().click();
  // The remaining extra pair moves up to position 2.
  await expect(page.getByRole('textbox', { name: 'Certificate 3' })).toBeHidden();
  await expect(page.getByRole('textbox', { name: 'Certificate 2' })).toHaveValue(
    third.cert
  );
  await expect(page.getByRole('textbox', { name: 'Private Key 2' })).toHaveValue(
    third.key
  );

  await sslsPom.getAddBtn(page).click();
  await uiHasToastMsg(page, { hasText: 'Add SSL Successfully' });
  await sslsPom.isIndexPage(page);

  const list = await getSSLListReq(e2eReq, { page: 1, page_size: 10 });
  const stored = list.list[0].value;
  expect(stored.certs).toEqual([third.cert]);
  // The Admin API never returns keys, so the length is what can be checked.
  expect(stored.keys ?? []).toHaveLength(0);
});
