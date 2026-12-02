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
// Everything a spec needs to know about how the screens of a resource are put
// together: addresses, controls, dialogs and the steps between them. A spec
// says what it does and these say how, so a change of the layout is made here
// and in no spec.

import { uiGoto } from '@e2e/utils/ui';
import {
  uiDetailActions,
  uiDetailDelete,
  uiDetailIdFromUrl,
  uiExpectDetailId,
  uiViewIdBtn,
} from '@e2e/utils/ui/detail';
import { uiRowMenuDelete } from '@e2e/utils/ui/list-rows';
import { expect, type Page } from '@playwright/test';

import type { FileRouteTypes } from '@/routeTree.gen';

type ResourceConfig = {
  /** As the controls name one, such as `Route`. */
  singular: string;
  /** As the navigation and the headings name them, such as `Routes`. */
  plural: string;
  /** Address templates. Their `$` parts are filled in order by the ids. */
  list: FileRouteTypes['to'];
  add: FileRouteTypes['to'];
  detail: FileRouteTypes['to'];
};

const PARAM = /\$\w+/g;

const fill = (template: string, ids: string[]) => {
  let next = 0;
  return template.replace(PARAM, (param) => ids[next++] ?? param);
};

/** Matches the end of a path. A part without an id matches any value. */
const pathPattern = (template: string, ids: string[]) => {
  let next = 0;
  const source = template
    .split('/')
    .map((part) => {
      if (!part.startsWith('$')) return part;
      const id = ids[next++];
      return id === undefined
        ? '[^/]+'
        : encodeURIComponent(id).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    })
    .join('/');
  return new RegExp(`${source}/?$`);
};

export const resourcePom = (config: ResourceConfig) => {
  const { singular, plural, list, add, detail } = config;
  const go = (page: Page, template: string, ids: string[]) =>
    uiGoto(page, fill(template, ids) as FileRouteTypes['to']);
  const expectPath = (page: Page, template: string, ids: string[]) =>
    expect(page).toHaveURL((url) =>
      pathPattern(template, ids).test(url.pathname)
    );

  const button = (page: Page, name: string) =>
    page.getByRole('button', { name, exact: true });
  const getDeleteDialog = (page: Page) =>
    page.getByRole('dialog', { name: `Delete ${singular}` });
  const confirmDelete = (page: Page) =>
    getDeleteDialog(page)
      .getByRole('button', { name: 'Delete', exact: true })
      .click();
  const getRow = (page: Page, name: string | RegExp) =>
    page.getByRole('row', { name });

  const isDetailPage = async (page: Page) => {
    await expectPath(page, detail, []);
    await expect(
      page.getByRole('heading', { name: `Edit ${singular}`, exact: true })
    ).toBeVisible();
    await expect(button(page, 'Save')).toBeVisible();
  };

  /**
   * Presses a button that sends the form, and gives back the resource that the
   * gateway answered with, if it accepted it.
   */
  const send = async (page: Page, name: string, method: 'POST' | 'PUT') => {
    const answer = page.waitForResponse(
      (res) =>
        res.request().method() === method &&
        res.url().includes('/apisix/admin/'),
      { timeout: 10000 }
    );
    await button(page, name).click();
    const res = await answer.catch(() => undefined);
    if (!res?.ok()) return undefined;
    return ((await res.json()) as { value: { id: string } }).value;
  };

  return {
    // addresses
    listPath: (...ids: string[]) => fill(list, ids),
    detailPath: (...ids: string[]) => fill(detail, ids),
    detailPattern: (...ids: string[]) => pathPattern(detail, ids),
    expectListUrl: (page: Page, ...ids: string[]) =>
      expectPath(page, list, ids),
    toIndex: (page: Page, ...ids: string[]) => go(page, list, ids),
    toAdd: (page: Page, ...ids: string[]) => go(page, add, ids),
    toDetail: (page: Page, ...ids: string[]) => go(page, detail, ids),
    expectDetailUrl: (page: Page, ...ids: string[]) =>
      expectPath(page, detail, ids),
    idFromUrl: uiDetailIdFromUrl,

    // which screen is shown
    isIndexPage: async (page: Page) => {
      await expectPath(page, list, []);
      await expect(
        page.getByRole('heading', { name: plural, exact: true })
      ).toBeVisible();
    },
    isAddPage: async (page: Page) => {
      await expectPath(page, add, []);
      await expect(
        page.getByRole('heading', { name: `Add ${singular}` })
      ).toBeVisible();
    },
    isDetailPage,
    expectId: uiExpectDetailId,
    getViewIdBtn: uiViewIdBtn,
    getActionsBtn: uiDetailActions,

    // the list
    getNavBtn: (page: Page) =>
      page.getByRole('link', { name: plural, exact: true }),
    getBackBtn: (page: Page) =>
      page.getByRole('link', { name: `Back to ${plural}` }),
    getAddEntryBtn: (page: Page) =>
      page.getByRole('link', { name: `Add ${singular}`, exact: true }),
    getRow,
    openFromList: (page: Page, name: string | RegExp) =>
      getRow(page, name).getByRole('link').click(),
    deleteFromList: async (page: Page, name: string | RegExp) => {
      await uiRowMenuDelete(page, getRow(page, name));
      await confirmDelete(page);
    },

    // adding and changing
    getAddBtn: (page: Page) => button(page, 'Add'),
    /**
     * Adds, and then opens what was added. The screen itself goes back to the
     * list, and a spec goes on with the new resource.
     */
    submitAdd: async (page: Page) => {
      const parents = page.url();
      const added = await send(page, 'Add', 'POST');
      if (!added) return;
      await expect(page).not.toHaveURL(parents);
      const ids = (
        pathPattern(add, []).exec(new URL(parents).pathname)?.[0] ?? ''
      )
        .split('/')
        .filter(Boolean);
      const above = add
        .split('/')
        .filter(Boolean)
        .flatMap((part, i) => (part.startsWith('$') ? [ids[i]] : []));
      await go(page, detail, [...above, added.id]);
    },
    /** A stored resource is open for editing as soon as it is shown. */
    startEdit: async (page: Page) => {
      await expect(button(page, 'Save')).toBeVisible();
    },
    getSaveBtn: (page: Page) => button(page, 'Save'),
    /** Saves, and then opens the resource again, as `submitAdd` does. */
    save: async (page: Page) => {
      const shown = page.url();
      if (!(await send(page, 'Save', 'PUT'))) return;
      await expect(page).not.toHaveURL(shown);
      await uiGoto(
        page,
        new URL(shown).pathname.replace(/^\/ui/, '') as FileRouteTypes['to']
      );
    },
    getCancelBtn: (page: Page) => button(page, 'Cancel'),
    cancel: (page: Page) => button(page, 'Cancel').click(),

    // deleting
    startDelete: uiDetailDelete,
    getDeleteDialog,
    confirmDelete,
    deleteFromDetail: async (page: Page) => {
      await uiDetailDelete(page);
      await confirmDelete(page);
    },
  };
};
