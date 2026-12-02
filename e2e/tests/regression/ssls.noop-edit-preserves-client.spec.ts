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

// Regression for a silent data-loss bug found while fixing the
// skip_mtls_uri_regex field (#3417 follow-up): the client section of the
// SSL detail page, which is only rendered when mTLS is on, lost its values
// around toggling Edit, so saving without a change DELETED the mTLS client
// block (the PUT succeeded and the verification was gone). The stored
// values must be the default values of the form.

import { sslsPom } from '@e2e/pom/ssls';
import { genTLS, randomId } from '@e2e/utils/common';
import { e2eReq } from '@e2e/utils/req';
import { test } from '@e2e/utils/test';
import { uiGoto } from '@e2e/utils/ui';
import { uiDetailEdit } from '@e2e/utils/ui/detail';
import { expect } from '@playwright/test';

import { deleteAllSSLs } from '@/apis/ssls';
import type { APISIXType } from '@/types/schema/apisix';

test.beforeAll(async () => {
  await deleteAllSSLs(e2eReq);
});

test.afterAll(async () => {
  await deleteAllSSLs(e2eReq);
});

test('no-op edit-save preserves the mTLS client block', async ({ page }) => {
  const { cert, key } = await genTLS();
  const sni = `${randomId('reg-client-keep')}.example.com`;
  const res = await e2eReq.put<{ value: APISIXType['SSL'] }>(
    `/ssls/${randomId('reg-client-keep')}`,
    {
      snis: [sni],
      cert,
      key,
      client: {
        ca: cert,
        depth: 2,
        skip_mtls_uri_regex: ['/health.*', '/metrics'],
      },
    }
  );
  const id = res.data.value.id;

  await uiGoto(page, '/ssls/detail/$id', { id });
  await sslsPom.isDetailPage(page);

  await uiDetailEdit(page);
  // the API never returns the private key, so a save always needs it
  // re-entered — everything else must survive untouched
  await page.getByRole('textbox', { name: 'Key 1' }).fill(key);
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(
    page.getByTestId('toast').filter({ hasText: /success/i })
  ).toBeVisible();

  const after = await e2eReq.get<{ value: APISIXType['SSL'] }>(`/ssls/${id}`);
  const client = after.data.value.client;
  expect(client).toBeTruthy();
  expect(client?.ca).toBe(cert);
  expect(client?.depth).toBe(2);
  expect(client?.skip_mtls_uri_regex).toEqual(['/health.*', '/metrics']);
});
