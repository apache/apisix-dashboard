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
import { streamRoutesPom } from '@e2e/pom/stream_routes';
import { randomId } from '@e2e/utils/common';
import { e2eReq } from '@e2e/utils/req';
import { test } from '@e2e/utils/test';
import { uiExpectTag } from '@e2e/utils/ui/tags';
import { expect } from '@playwright/test';

import { getStreamRouteReq, putStreamRouteReq } from '@/apis/stream_routes';
import { API_STREAM_ROUTES } from '@/config/constant';
import type { APISIXType } from '@/types/schema/apisix';

const created: string[] = [];

test.afterAll(async () => {
  for (const id of created) {
    await e2eReq.delete(`${API_STREAM_ROUTES}/${id}`);
  }
});

const create = async (fields: Partial<APISIXType['StreamRoute']>) => {
  const id = randomId('tls');
  await putStreamRouteReq(e2eReq, {
    id,
    server_port: 9100,
    upstream: { type: 'roundrobin', nodes: { '127.0.0.1:1980': 1 } },
    ...fields,
  } as APISIXType['StreamRoute']);
  created.push(id);
  return id;
};

const stored = async (id: string) =>
  (await getStreamRouteReq(e2eReq, id)).value;

test('saving keeps the SNIs and TLS passthrough of a stream route', async ({
  page,
}) => {
  const snis = ['a.example.com', '*.example.org'];
  const id = await create({ snis, tls_passthrough: true });

  await streamRoutesPom.toDetail(page, id);
  await streamRoutesPom.isDetailPage(page);
  for (const sni of snis) await uiExpectTag(page, 'SNIs', sni);
  await expect(
    page.getByRole('switch', { name: 'TLS Passthrough' })
  ).toBeChecked();

  await page.getByLabel('Description').first().fill('edited');
  await streamRoutesPom.save(page);

  expect(await stored(id)).toMatchObject({
    desc: 'edited',
    snis,
    tls_passthrough: true,
  });
});

test('a stored single SNI is shown in the list and saved as one', async ({
  page,
}) => {
  const id = await create({ sni: 'single.example.com' });

  await streamRoutesPom.toDetail(page, id);
  await streamRoutesPom.isDetailPage(page);
  await uiExpectTag(page, 'SNIs', 'single.example.com');

  await page.getByLabel('Description').first().fill('edited');
  await streamRoutesPom.save(page);

  const value = await stored(id);
  expect(value.snis).toEqual(['single.example.com']);
  expect(value.sni).toBeUndefined();
});
