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
// How the sections of a form are opened. A form that has no such switch, radio
// or heading shows the fields as they are, and these do nothing there.

import { expect, type Locator, type Page } from '@playwright/test';

type Context = Page | Locator;

/** Switches on a section whose settings exist only while it is on. */
export const uiEnableSection = async (ctx: Context, name: string) => {
  const toggle = ctx.getByRole('switch', { name, exact: true }).first();
  if ((await toggle.count()) === 0) return;
  if (!(await toggle.isChecked())) await toggle.click();
  await expect(toggle).toBeChecked();
};

const SOURCES = {
  reference: 'Existing upstream',
  nodes: 'Nodes',
  discovery: 'Service discovery',
};

/** Chooses where the upstream comes from. */
export const uiChooseUpstreamSource = async (
  ctx: Context,
  source: keyof typeof SOURCES
) => {
  const radio = ctx.getByRole('radio', { name: SOURCES[source], exact: true });
  if (source === 'reference') await uiEnableSection(ctx, 'Upstream');
  if ((await radio.count()) > 0) await radio.first().click();
};

/** Opens the settings that are kept behind a heading. */
export const uiOpenAdvanced = async (ctx: Context) => {
  const heading = ctx.getByRole('button', { name: 'Advanced settings' });
  if ((await heading.count()) === 0) return;
  if ((await heading.first().getAttribute('aria-expanded')) !== 'true') {
    await heading.first().click();
  }
};

/** The section of a form that holds the upstream of a route or a service. */
export const uiUpstreamSection = (ctx: Context) =>
  ctx.getByRole('group', { name: /^Upstream( Upstream)?$/ }).first();

/** Opens an editor that is only a button while it has no value. */
export const uiOpenOnDemand = async (ctx: Context, label: string) => {
  await uiOpenAdvanced(ctx);
  const open = ctx.getByRole('button', {
    name: `Configure ${label}`,
    exact: true,
  });
  if ((await open.count()) > 0) await open.click();
};
