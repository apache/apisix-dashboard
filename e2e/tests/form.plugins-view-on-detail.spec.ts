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
import { globalRulePom } from '@e2e/pom/global_rules';
import { pluginConfigsPom } from '@e2e/pom/plugin_configs';
import { e2eReq } from '@e2e/utils/req';
import { test } from '@e2e/utils/test';
import { uiGoto } from '@e2e/utils/ui';
import { expect } from '@playwright/test';

import { API_GLOBAL_RULES, API_PLUGIN_CONFIGS } from '@/config/constant';

const stamp = Date.now();
const globalRuleId = `view-plugins-gr-${stamp}`;
const pluginConfigId = `view-plugins-pc-${stamp}`;
const plugins = { 'response-rewrite': { body: 'view only' } };

test.beforeAll(async () => {
  await e2eReq.put(`${API_GLOBAL_RULES}/${globalRuleId}`, { plugins });
  await e2eReq.put(`${API_PLUGIN_CONFIGS}/${pluginConfigId}`, { plugins });
});

test.afterAll(async () => {
  await e2eReq.delete(`${API_GLOBAL_RULES}/${globalRuleId}`).catch(() => {
    // already removed
  });
  await e2eReq.delete(`${API_PLUGIN_CONFIGS}/${pluginConfigId}`).catch(() => {
    // already removed
  });
});

const cases = [
  {
    name: 'global rule',
    open: async (page: Parameters<typeof uiGoto>[0]) => {
      await uiGoto(page, '/global_rules/detail/$id', { id: globalRuleId });
      await globalRulePom.isDetailPage(page);
    },
  },
  {
    name: 'plugin config',
    open: async (page: Parameters<typeof uiGoto>[0]) => {
      await uiGoto(page, '/plugin_configs/detail/$id', { id: pluginConfigId });
      await pluginConfigsPom.isDetailPage(page);
    },
  },
];

for (const { name, open } of cases) {
  test(`a plugin of the ${name} can be opened for viewing on the detail page`, async ({
    page,
  }) => {
    await open(page);

    const card = page.getByTestId('plugin-response-rewrite');
    await expect(card.getByRole('button', { name: 'View' })).toBeEnabled();
    await card.getByRole('button', { name: 'View' }).click();

    const drawer = page.getByRole('dialog', { name: 'View Plugin' });
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole('button', { name: 'Save' })).toBeHidden();
    await expect(drawer.getByRole('button', { name: 'Add' })).toBeHidden();
  });
}
