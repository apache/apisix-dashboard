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
import type { CommonPOM } from '@e2e/pom/type';
import { expect, type Locator, type Page } from '@playwright/test';

import type { FileRouteTypes } from '@/routeTree.gen';

import { env } from '../env';

export const uiGoto = <T extends FileRouteTypes['to']>(
  page: Page,
  path: T,
  params?: T extends `${string}$${string}` ? Record<string, string> : never
) => {
  let finalPath = path as string;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      finalPath = finalPath.replace(`$${key}`, value);
    });
  }
  return page.goto(`${env.E2E_TARGET_URL}${finalPath.substring(1)}`);
};

export const uiHasToastMsg = async (
  page: Page,
  ...filterOpts: Parameters<Locator['filter']>
) => {
  const alertMsg = page.getByTestId('toast').filter(...filterOpts);
  // Increased timeout for CI environment (30s instead of default 5s)
  try {
    await expect(alertMsg).toBeVisible({ timeout: 25000 });
  } catch (e) {
    const alerts = await page.getByTestId('toast').all();
    const texts = await Promise.all(alerts.map((a) => a.textContent()));
    console.error(`Failed to find toast with filter options: ${JSON.stringify(filterOpts)}`);
    console.error(`Currently visible alerts: ${JSON.stringify(texts)}`);
    throw e;
  }
  // The library marks the close button aria-hidden while the toast is not
  // focused, so it is invisible to role queries. Match it by its label.
  await alertMsg.getByLabel('Close').click();
  await expect(alertMsg).not.toBeVisible();
};

export const uiEnsureSettingsClosed = async (page: Page) => {
  const settingsModal = page.getByRole('dialog', { name: 'Settings' });
  // Wait a bit for modal to potentially appear
  await page.waitForTimeout(500);
  if (await settingsModal.isVisible()) {
    await settingsModal.getByRole('button', { name: 'Cancel' }).click();
    await expect(settingsModal).toBeHidden();
  }
};

export async function uiCannotSubmitEmptyForm(page: Page, pom: CommonPOM) {
  await pom.getAddBtn(page).click();
  await pom.isAddPage(page);
  await uiHasToastMsg(page, {
    hasText: 'invalid configuration',
  });
}

export async function uiFillHTTPStatuses(
  input: Locator,
  ...statuses: string[]
) {
  for (const status of statuses) {
    await input.fill(status);
    await input.press('Enter');
  }
}

export const uiClearMonacoEditor = async (page: Page, editor?: Locator) => {
  if (editor) {
    // Use the specific editor element to find its Monaco instance
    await editor.click();
    await page.keyboard.press('Control+A');
    await page.keyboard.press('Delete');
  } else {
    await page.evaluate(() => {
      const ed = window.__monacoEditor__;
      ed.getModel()?.setValue('');
    });
  }
};

export const uiGetMonacoEditor = async (
  page: Page,
  parent: Locator,
  clear = true
) => {
  // Wait for Monaco editor to load
  const editorLoading = parent.getByTestId('editor-loading');
  await expect(editorLoading).toBeHidden();
  const editor = parent.locator('.monaco-editor').first();
  await expect(editor).toBeVisible({ timeout: 10000 });

  if (clear) {
    await uiClearMonacoEditor(page, editor);
  }

  return editor;
};

export const uiFillMonacoEditor = async (
  page: Page,
  editor: Locator,
  value: string
) => {
  await editor.click();
  // Wait for the Monaco global to be wired up (set when an editor instance
  // mounts — same hook uiClearMonacoEditor depends on).
  await page.waitForFunction(
    () => typeof window.__monacoEditor__ !== 'undefined',
    null,
    { timeout: 10_000 }
  );
  // Set value directly on the model. Going through keystroke `fill()`
  // triggers Monaco's auto-bracket / auto-quote pairing, which silently
  // corrupts JSON inputs containing `{` or `"`.
  await page.evaluate((v) => {
    const ed = window.__monacoEditor__;
    ed.getModel()?.setValue(v);
  }, value);
  await editor.blur();
  await page.waitForTimeout(800);
};

/**
 * Read an editor's contents back.
 *
 * Reads the Monaco model, the same source `uiFillMonacoEditor` and
 * `uiClearMonacoEditor` write to. Do not scrape the DOM for this: the hidden
 * `textarea` holds only a small buffer around the cursor rather than the whole
 * document, and `.view-line` elements are virtualised, so both return partial
 * content until the editor has finished painting.
 *
 * Polls, because the drawer that owns the editor mounts it asynchronously and
 * `window.__monacoEditor__` can still point at a previously mounted instance
 * for a moment after a new drawer opens.
 */
export const uiGetMonacoEditorValue = async (page: Page, parent: Locator) => {
  await expect(parent.getByTestId('editor-loading')).toBeHidden();
  await expect(parent.locator('.monaco-editor').first()).toBeVisible({
    timeout: 10_000,
  });

  await expect
    .poll(
      () =>
        page.evaluate(
          () => window.__monacoEditor__?.getModel()?.getValue().length ?? 0
        ),
      { timeout: 10_000 }
    )
    .toBeGreaterThan(0);

  return page.evaluate(
    () => window.__monacoEditor__?.getModel()?.getValue() ?? ''
  );
};
