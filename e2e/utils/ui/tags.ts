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
// The fields that hold several values as chips, such as the URIs of a route.

import { expect, type Locator, type Page } from '@playwright/test';

type Context = Page | Locator;

const pageOf = (ctx: Context): Page =>
  typeof (ctx as Locator).page === 'function'
    ? (ctx as Locator).page()
    : (ctx as Page);

const input = (ctx: Context, label: string) =>
  ctx.getByRole('combobox', { name: label, exact: true });

/** The chips of a field, with its input. */
const chips = (ctx: Context, label: string) =>
  ctx.getByRole('toolbar').filter({ has: input(pageOf(ctx), label) });

export const uiAddTag = async (ctx: Context, label: string, value: string) => {
  await input(ctx, label).fill(value);
  await input(ctx, label).press('Enter');
  await expect(input(ctx, label)).toHaveValue('');
};

/** Replaces all values of a field with one. */
export const uiSetTag = async (ctx: Context, label: string, value: string) => {
  const remove = chips(ctx, label).getByRole('button', { name: /^Remove / });
  while ((await remove.count()) > 0) await remove.first().click();
  await uiAddTag(ctx, label, value);
};

export const uiExpectTag = async (
  ctx: Context,
  label: string,
  value: string
) => {
  await expect(chips(ctx, label).getByText(value, { exact: true })).toBeVisible();
  // the button of a chip is named after the value as it is, not HTML escaped
  await expect(
    chips(ctx, label).getByRole('button', {
      name: `Remove ${value}`,
      exact: true,
    })
  ).toBeVisible();
};

export const uiFillUri = (ctx: Context, uri: string) =>
  uiSetTag(ctx, 'URIs', uri);

export const uiExpectUri = (ctx: Context, uri: string) =>
  uiExpectTag(ctx, 'URIs', uri);
