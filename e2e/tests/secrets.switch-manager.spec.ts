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
import { e2eReq } from '@e2e/utils/req';
import { test } from '@e2e/utils/test';
import { expect } from '@playwright/test';

import { API_SECRETS } from '@/config/constant';

test('switching the manager keeps the typed values and submits only the selected manager', async ({
  page,
}) => {
  const id = `switch-manager-${Date.now()}`;

  try {
    await secretsPom.toIndex(page);
    await secretsPom.getAddSecretBtn(page).click();
    await secretsPom.isAddPage(page);

    await page.getByRole('textbox', { name: 'ID', exact: true }).fill(id);
    await page.getByLabel('URI', { exact: true }).fill('http://vault.example.com:8200');
    await page.getByLabel('Prefix', { exact: true }).fill('/secret/test');
    await page.getByLabel('Token', { exact: true }).fill('vault-token');

    const managerSection = page.getByRole('group', { name: 'Secret Manager' });
    await managerSection.getByRole('combobox').click();
    await page.getByRole('option', { name: 'aws' }).click();
    await expect(page.getByLabel('URI', { exact: true })).toBeHidden();
    await page.getByLabel('Access Key ID', { exact: true }).fill('AKIAEXAMPLE');

    await managerSection.getByRole('combobox').click();
    await page.getByRole('option', { name: 'vault' }).click();
    await expect(page.getByLabel('URI', { exact: true })).toHaveValue(
      'http://vault.example.com:8200'
    );

    const request = page.waitForRequest(
      (r) => r.method() === 'PUT' && r.url().includes(`/secrets/vault/${id}`)
    );
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    const body = (await request).postDataJSON() as Record<string, unknown>;

    expect(body).toMatchObject({
      uri: 'http://vault.example.com:8200',
      prefix: '/secret/test',
      token: 'vault-token',
    });
    expect(body).not.toHaveProperty('access_key_id');
    await secretsPom.isIndexPage(page);
  } finally {
    await e2eReq.delete(`${API_SECRETS}/vault/${id}`).catch(() => {
      // never created, or already removed
    });
  }
});

test('a gcp secret always submits ssl_verify, off unless switched on', async ({
  page,
}) => {
  const id = `gcp-ssl-verify-${Date.now()}`;

  try {
    await secretsPom.toIndex(page);
    await secretsPom.getAddSecretBtn(page).click();
    await secretsPom.isAddPage(page);

    await page.getByRole('textbox', { name: 'ID', exact: true }).fill(id);
    const managerSection = page.getByRole('group', { name: 'Secret Manager' });
    await managerSection.getByRole('combobox').click();
    await page.getByRole('option', { name: 'gcp' }).click();
    await page.getByLabel('Auth File', { exact: true }).fill('/etc/gcp/auth.json');

    const request = page.waitForRequest(
      (r) => r.method() === 'PUT' && r.url().includes(`/secrets/gcp/${id}`)
    );
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    const body = (await request).postDataJSON() as Record<string, unknown>;

    expect(body).toMatchObject({
      auth_file: '/etc/gcp/auth.json',
      ssl_verify: false,
    });
    await secretsPom.isIndexPage(page);
  } finally {
    await e2eReq.delete(`${API_SECRETS}/gcp/${id}`).catch(() => {
      // never created, or already removed
    });
  }
});
