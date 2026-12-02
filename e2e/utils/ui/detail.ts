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
import { expect, type Page } from '@playwright/test';

/** The menu button with the actions on the resource of a detail page. */
export const uiDetailActions = (page: Page) =>
  page.getByRole('button', { name: 'Actions', exact: true });

/** The control in a detail header that shows the id of the resource. */
export const uiViewIdBtn = (page: Page) =>
  page.getByRole('button', { name: 'View ID', exact: true });

const uiDetailAction = async (page: Page, name: 'Edit' | 'Delete') => {
  await uiDetailActions(page).click();
  await page.getByRole('menuitem', { name, exact: true }).click();
};

export const uiDetailEdit = (page: Page) => uiDetailAction(page, 'Edit');

/** Chooses Delete, which asks for a confirmation in a dialog. */
export const uiDetailDelete = (page: Page) => uiDetailAction(page, 'Delete');

/** A detail page shows its resource read-only, with the actions on it. */
export const uiIsReadOnlyDetail = async (page: Page, timeout?: number) => {
  await expect(uiViewIdBtn(page)).toBeVisible({ timeout });
  await expect(uiDetailActions(page)).toBeVisible({ timeout });
};

export const uiExpectDetailId = async (page: Page, id: string) => {
  await uiViewIdBtn(page).click();
  const popover = page.getByRole('dialog');
  await expect(popover.getByText(id, { exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(popover).toBeHidden();
};

/** The id of the resource of a detail page, which ends its address. */
export const uiDetailIdFromUrl = (page: Page) =>
  decodeURIComponent(new URL(page.url()).pathname.split('/').pop() ?? '');
