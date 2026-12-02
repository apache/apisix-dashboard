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
import { globalRulePom as pom } from '@e2e/pom/global_rules';
import { e2eReq } from '@e2e/utils/req';
import { test } from '@e2e/utils/test';
import {
  uiFillMonacoEditor,
  uiGetMonacoEditor,
  uiHasToastMsg,
} from '@e2e/utils/ui';
import { expect, type Page } from '@playwright/test';

import { API_GLOBAL_RULES } from '@/config/constant';

type Plugins = Record<string, Record<string, unknown>>;

const purge = async () => {
  const res = await e2eReq.get(API_GLOBAL_RULES);
  for (const item of res.data?.list || []) {
    await e2eReq.delete(`${API_GLOBAL_RULES}/${item.value.id}`);
  }
};
const putRule = (id: string, plugins: Plugins) =>
  e2eReq.put(`${API_GLOBAL_RULES}/${id}`, { plugins });
const readRules = async (): Promise<Record<string, Plugins>> => {
  const res = await e2eReq.get(API_GLOBAL_RULES);
  return Object.fromEntries(
    (res.data?.list || []).map(
      (item: { value: { id: string; plugins: Plugins } }) => [
        item.value.id,
        item.value.plugins,
      ]
    )
  );
};

const pickPlugin = async (page: Page, plugin: string) => {
  await pom.getAddPluginBtn(page).click();
  const picker = page.getByRole('dialog', { name: 'Select Plugins' });
  await picker.getByPlaceholder('Search').fill(plugin);
  await picker
    .getByTestId(`plugin-${plugin}`)
    .getByRole('button', { name: 'Add' })
    .click();
  return page.getByRole('dialog', { name: 'Add Plugin' });
};

const fill = async (
  page: Page,
  drawer: ReturnType<Page['getByRole']>,
  value: string
) => {
  const editor = await uiGetMonacoEditor(page, drawer);
  await uiFillMonacoEditor(page, editor, value);
};

test.describe.configure({ mode: 'serial' });

test.beforeEach(purge);

test.afterAll(purge);

test('a plugin is added, edited, switched off and deleted on its card', async ({
  page,
}) => {
  await pom.toIndex(page);
  await expect(page.getByText('No Global Rules yet')).toBeVisible();
  const card = pom.getCard(page, 'response-rewrite');

  await test.step('add: the rule gets the name of the plugin', async () => {
    const drawer = await pickPlugin(page, 'response-rewrite');
    await fill(page, drawer, '{"body": ');
    await drawer.getByRole('button', { name: 'Add' }).click();
    await expect(drawer.getByTestId('plugin-config-error')).toHaveText(
      'JSON format is not valid'
    );
    await fill(page, drawer, '{"body": "first"}');
    await drawer.getByRole('button', { name: 'Add' }).click();
    await expect(drawer).toBeHidden();
    await expect(card).toBeVisible();
    expect(await readRules()).toEqual({
      'response-rewrite': { 'response-rewrite': { body: 'first' } },
    });
  });

  await test.step('a standard card has no warning', async () => {
    await expect(page.getByText('highly recommended')).toBeHidden();
    await expect(card.getByText('Rule response-rewrite')).toBeHidden();
  });

  await test.step('a plugin that is in a rule is not offered again', async () => {
    await pom.getAddPluginBtn(page).click();
    const picker = page.getByRole('dialog', { name: 'Select Plugins' });
    await picker.getByPlaceholder('Search').fill('response-rewrite');
    await expect(picker.getByTestId('plugin-response-rewrite')).toBeHidden();
    await page.keyboard.press('Escape');
    await expect(picker).toBeHidden();
  });

  await test.step('edit', async () => {
    await card.getByRole('button', { name: 'Edit' }).click();
    const drawer = page.getByRole('dialog', { name: 'Edit Plugin' });
    await fill(page, drawer, '{"body": "second"}');
    await drawer.getByRole('button', { name: 'Save' }).click();
    await expect(drawer).toBeHidden();
    expect((await readRules())['response-rewrite']).toEqual({
      'response-rewrite': { body: 'second' },
    });
  });

  await test.step('switch off after a confirmation, then on', async () => {
    const toggle = card.getByRole('switch');
    await expect(toggle).toBeChecked();
    await toggle.click();
    await page
      .getByRole('dialog', { name: 'Disable plugin response-rewrite' })
      .getByRole('button', { name: 'Disable' })
      .click();
    await expect(toggle).not.toBeChecked();
    expect((await readRules())['response-rewrite']).toEqual({
      'response-rewrite': { body: 'second', _meta: { disable: true } },
    });
    await toggle.click();
    await page
      .getByRole('dialog', { name: 'Enable plugin response-rewrite' })
      .getByRole('button', { name: 'Enable' })
      .click();
    await expect(toggle).toBeChecked();
    expect((await readRules())['response-rewrite']).toEqual({
      'response-rewrite': { body: 'second' },
    });
  });

  await test.step('delete', async () => {
    await card.getByRole('button', { name: 'Delete' }).click();
    await page
      .getByRole('dialog', { name: 'Delete response-rewrite' })
      .getByRole('button', { name: 'Delete' })
      .click();
    await expect(card).toBeHidden();
    expect(await readRules()).toEqual({});
  });
});

test('the search takes cards by plugin name', async ({ page }) => {
  await putRule('cors', { cors: {} });
  await putRule('request-id', { 'request-id': {} });
  await pom.toIndex(page);
  await expect(pom.getCard(page, 'cors')).toBeVisible();
  const box = pom.getSearchBox(page);
  expect((await box.boundingBox())!.width).toBe(320);
  await box.fill('REQUEST');
  await expect(pom.getCard(page, 'cors')).toBeHidden();
  await expect(pom.getCard(page, 'request-id')).toBeVisible();
  await box.fill('nothing-like-this');
  await expect(page.getByText('No matching results')).toBeVisible();
});

test('a plugin of a shared rule is edited without touching the others', async ({
  page,
}) => {
  await putRule('mixed', { cors: {}, 'request-id': {} });
  await pom.toIndex(page);
  await expect(page.getByText('highly recommended')).toBeVisible();
  const card = pom.getCard(page, 'request-id', 'mixed');
  await expect(card.getByText('Rule mixed')).toBeVisible();
  await expect(card.getByText('Multiple plugins')).toBeVisible();

  await card.getByRole('button', { name: 'Edit' }).click();
  const drawer = page.getByRole('dialog', { name: 'Edit Plugin' });
  await fill(page, drawer, '{"include_in_response": false}');
  await drawer.getByRole('button', { name: 'Save' }).click();
  await expect(drawer).toBeHidden();
  const rules = await readRules();
  expect(Object.keys(rules.mixed).sort()).toEqual(['cors', 'request-id']);
  expect(rules.mixed['request-id'].include_in_response).toBe(false);
});

test('deleting from a shared rule offers the plugin or the whole rule', async ({
  page,
}) => {
  await putRule('mixed', { cors: {}, 'request-id': {}, gzip: {} });
  await pom.toIndex(page);
  const dialog = page.getByRole('dialog', { name: 'Delete cors' });

  await pom
    .getCard(page, 'cors', 'mixed')
    .getByRole('button', { name: 'Delete' })
    .click();
  // the gateway gives the plugins of a rule in no particular order
  for (const name of ['cors', 'request-id', 'gzip']) {
    await expect(dialog.getByText(/has these plugins/)).toContainText(name);
  }
  await dialog.getByRole('button', { name: 'Remove this plugin only' }).click();
  await expect(dialog).toBeHidden();
  expect(Object.keys((await readRules()).mixed).sort()).toEqual([
    'gzip',
    'request-id',
  ]);

  await pom
    .getCard(page, 'gzip', 'mixed')
    .getByRole('button', { name: 'Delete' })
    .click();
  await page
    .getByRole('dialog', { name: 'Delete gzip' })
    .getByRole('button', { name: 'Delete the whole rule' })
    .click();
  await expect(page.getByText('No Global Rules yet')).toBeVisible();
  expect(await readRules()).toEqual({});
});

test('an empty rule has a card that deletes it', async ({ page }) => {
  await putRule('hollow', {});
  await pom.toIndex(page);
  const card = page.locator('[data-rule="hollow"]');
  await expect(card).toContainText('Empty rule');
  await expect(card.getByRole('switch')).toBeHidden();
  await card.getByRole('button', { name: 'Delete' }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Delete' })
    .click();
  await expect(card).toBeHidden();
  expect(await readRules()).toEqual({});
});

test('adding is refused when another rule has taken the name', async ({
  page,
}) => {
  await putRule('gzip', { cors: {} });
  await pom.toIndex(page);
  const drawer = await pickPlugin(page, 'gzip');
  await fill(page, drawer, '{}');
  await drawer.getByRole('button', { name: 'Add' }).click();
  await uiHasToastMsg(page, { hasText: 'already holds other plugins' });
  await expect(drawer).toBeVisible();
  expect(await readRules()).toEqual({ gzip: { cors: expect.anything() } });
});
