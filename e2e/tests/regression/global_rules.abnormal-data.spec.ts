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
// The Admin API of this version refuses a plugin that two global rules have
// and a plugin it does not know, but older versions and writes to etcd leave
// such data behind. The list is given by the test, and the writes are caught.

import { globalRulePom as pom } from '@e2e/pom/global_rules';
import { pluginsPom } from '@e2e/pom/plugins';
import { test } from '@e2e/utils/test';
import { uiFillMonacoEditor, uiGetMonacoEditor } from '@e2e/utils/ui';
import { expect, type Page } from '@playwright/test';

type Rules = Record<string, Record<string, object>>;

const serve = async (page: Page, rules: Rules) => {
  const writes: [string, string, unknown?][] = [];
  await page.route(
    /\/apisix\/admin\/global_rules(\/[^/?]+)?(\?.*)?$/,
    async (route) => {
      const request = route.request();
      const id = new URL(request.url()).pathname.split('/global_rules/')[1];
      if (request.method() === 'GET') {
        const list = Object.entries(rules).map(([key, plugins]) => ({
          key: `/apisix/global_rules/${key}`,
          value: { id: key, plugins },
        }));
        await route.fulfill({
          headers: { server: 'APISIX/3.21.0' },
          json: { total: list.length, list },
        });
        return;
      }
      if (request.method() === 'DELETE') {
        writes.push(['DELETE', id]);
        delete rules[id];
      } else {
        const body = request.postDataJSON() as {
          plugins: Record<string, object>;
        };
        writes.push([request.method(), id, body]);
        rules[id] = body.plugins;
      }
      await route.fulfill({ json: { value: { id } } });
    }
  );
  await pom.toIndex(page);
  return writes;
};

test('a plugin of two rules is named, and saving one copy removes the other', async ({
  page,
}) => {
  const writes = await serve(page, {
    first: { 'request-id': { header_name: 'X-First' } },
    'request-id': { 'request-id': { header_name: 'X-Second' } },
  });
  await expect(page.getByRole('alert').first()).toContainText(
    'These plugins are in several rules: request-id.'
  );
  const card = pom.getCard(page, 'request-id', 'first');
  await expect(card.getByText('In several rules')).toBeVisible();

  await card.getByRole('button', { name: 'Edit' }).click();
  const choose = page.getByRole('dialog', {
    name: 'request-id is in several rules',
  });
  await expect(choose).toContainText('X-First');
  await expect(choose).toContainText('X-Second');
  await choose
    .getByTestId('copy-first')
    .getByRole('button', { name: 'Keep this copy' })
    .click();

  const drawer = pluginsPom.getEditDialog(page);
  const editor = await uiGetMonacoEditor(page, drawer);
  await uiFillMonacoEditor(page, editor, '{"header_name": "X-Kept"}');
  await drawer.getByRole('button', { name: 'Save' }).click();
  const confirm = page.getByRole('dialog', { name: 'Save plugin request-id' });
  await expect(confirm).toContainText('removed: request-id.');
  expect(writes).toEqual([]);
  await confirm.getByRole('button', { name: 'Save' }).click();

  await expect(drawer).toBeHidden();
  expect(writes).toEqual([
    ['DELETE', 'request-id'],
    ['PUT', 'first', { plugins: { 'request-id': { header_name: 'X-Kept' } } }],
  ]);
});

test('an unknown plugin can only be viewed and deleted, and saving a neighbour drops it', async ({
  page,
}) => {
  const writes = await serve(page, {
    mixed: { gone: { a: 1 }, 'request-id': {} },
  });
  const unknown = pom.getCard(page, 'gone', 'mixed');
  await expect(unknown.getByText('Unavailable')).toBeVisible();
  await expect(unknown.getByRole('switch')).toBeDisabled();
  await expect(unknown.getByRole('button', { name: 'Edit' })).toBeHidden();
  await expect(unknown.getByRole('button', { name: 'View' })).toBeVisible();

  const card = pom.getCard(page, 'request-id', 'mixed');
  await card.getByRole('button', { name: /Multiple plugins/ }).hover();
  await expect(
    page.getByText('Saving removes gone from this rule')
  ).toBeVisible();
  await card.getByRole('switch').click();
  const confirm = page.getByRole('dialog', { name: 'Disable plugin request-id' });
  await expect(confirm).toContainText('removed as well: gone.');
  await confirm.getByRole('button', { name: 'Disable' }).click();
  await expect(unknown).toBeHidden();
  expect(writes).toEqual([
    [
      'PUT',
      'mixed',
      { plugins: { 'request-id': { _meta: { disable: true } } } },
    ],
  ]);
});

test('two rules with the same two plugins cannot be saved one by one', async ({
  page,
}) => {
  const writes = await serve(page, {
    a: { cors: {}, 'request-id': {} },
    b: { cors: {}, 'request-id': {} },
  });
  const card = pom.getCard(page, 'request-id', 'a');
  await card.getByRole('button', { name: /In several rules/ }).hover();
  await expect(
    page.getByText('cannot be saved before cors is resolved')
  ).toBeVisible();
  await card.getByRole('switch').click();
  await page
    .getByRole('dialog', { name: 'request-id is in several rules' })
    .getByTestId('copy-a')
    .getByRole('button', { name: 'Keep this copy' })
    .click();
  await expect(page.getByTestId('toast')).toContainText(
    'Delete one of those rules first'
  );
  expect(writes).toEqual([]);
});

test('the copies of a duplicate are compared and none is chosen beforehand', async ({
  page,
}) => {
  const writes = await serve(page, {
    first: { 'request-id': { header_name: 'X-First' } },
    'request-id': { 'request-id': { header_name: 'X-Second' } },
  });
  await page.getByRole('link', { name: 'Migrate' }).click();
  const next = page.getByRole('button', { name: 'Next', exact: true });
  await next.click();
  await expect(page.getByText('X-First')).toBeVisible();
  await expect(next).toBeDisabled();
  await page
    .getByRole('radio', { name: 'Keep the copy of rule first' })
    .click();
  await next.click();
  await expect(
    page.getByText('Delete rule request-id (plugins: request-id)')
  ).toBeVisible();
  expect(writes).toEqual([]);
});
