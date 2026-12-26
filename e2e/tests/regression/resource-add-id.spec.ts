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
import { consumersPom } from '@e2e/pom/consumers';
import { credentialsPom } from '@e2e/pom/credentials';
import { upstreamsPom } from '@e2e/pom/upstreams';
import { randomId } from '@e2e/utils/common';
import { e2eReq } from '@e2e/utils/req';
import { test } from '@e2e/utils/test';
import { uiOpenRowMenu } from '@e2e/utils/ui/list-rows';
import { expect } from '@playwright/test';

import { putConsumerReq } from '@/apis/consumers';
import { putCredentialReq } from '@/apis/credentials';
import { getUpstreamReq, putUpstreamReq } from '@/apis/upstreams';
import {
  API_CONSUMERS,
  API_CREDENTIALS,
  API_UPSTREAMS,
} from '@/config/constant';

for (const id of ['add', 'AdD']) {
  test(`upstream "${id}" opens its editor from both row actions`, async ({
    page,
  }) => {
    const name = randomId('upstream');
    const path = `${API_UPSTREAMS}/${id}`;
    // Never overwrite an existing resource with this fixed test ID.
    await expect(e2eReq.get(path)).rejects.toThrow(/404/);
    await putUpstreamReq(e2eReq, {
      id,
      name,
      nodes: [{ host: '127.0.0.1', port: 9989, weight: 1 }],
    });
    try {
      await upstreamsPom.toIndex(page);
      await upstreamsPom.openFromList(page, name);
      await upstreamsPom.isDetailPage(page);
      const input = page.getByRole('textbox', { name: 'Name', exact: true });
      await expect(input).toHaveValue(name);
      await page.reload();
      await expect(input).toHaveValue(name);
      await upstreamsPom.cancel(page);

      await uiOpenRowMenu(upstreamsPom.getRow(page, name));
      await page.getByRole('menuitem', { name: 'Edit', exact: true }).click();
      await upstreamsPom.isDetailPage(page);
      await input.fill(name + '-edited');
      await upstreamsPom.getSaveBtn(page).click();
      await upstreamsPom.isIndexPage(page);
      expect((await getUpstreamReq(e2eReq, id)).value.name).toBe(
        name + '-edited'
      );

      await upstreamsPom.getAddUpstreamBtn(page).click();
      await upstreamsPom.isAddPage(page);
      await expect(input).toBeEmpty();
    } finally {
      await e2eReq.delete(path);
    }
  });
}

test('consumer and credential IDs can both match the add path', async ({
  page,
}) => {
  const username = 'AdD';
  const id = 'add';
  const consumer = `${API_CONSUMERS}/${username}`;
  await expect(e2eReq.get(consumer)).rejects.toThrow(/404/);
  await putConsumerReq(e2eReq, { username });
  try {
    await putCredentialReq(e2eReq, {
      username,
      id,
      plugins: { 'key-auth': { key: randomId('test') } },
    });
    await consumersPom.toIndex(page);
    await page.getByRole('link', { name: username, exact: true }).click();
    await credentialsPom.isIndexPage(page);
    await credentialsPom.openFromList(page, id);
    await credentialsPom.isDetailPage(page);
    await page.reload();
    await credentialsPom.expectId(page, id);
    await credentialsPom.cancel(page);
    await credentialsPom.getAddCredentialBtn(page).click();
    await credentialsPom.isAddPage(page);
  } finally {
    await e2eReq
      .delete(`${API_CREDENTIALS(username)}/${id}`)
      .finally(() => e2eReq.delete(consumer));
  }
});
