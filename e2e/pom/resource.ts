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

import { uiGoto, uiHasToastMsg } from '@e2e/utils/ui';
import {
  uiDetailActions,
  uiDetailDelete,
  uiDetailEdit,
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
  /**
   * The page of a resource that is edited somewhere else. It has the id and the
   * actions, and the name in a list leads to it.
   */
  home?: FileRouteTypes['to'];
  /** The ids that name what was added, if the answer has no `id`. */
  addedIds?: (value: Record<string, string>, requestUrl: string) => string[];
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

/** The values that a path gives to the `$` parts of a template. */
const pathValues = (template: string, path: string) => {
  const parts = path.split('/').filter(Boolean);
  const wanted = template.split('/').filter(Boolean);
  const offset = parts.length - wanted.length;
  return wanted.flatMap((part, i) =>
    part.startsWith('$') ? [decodeURIComponent(parts[offset + i] ?? '')] : []
  );
};

export const resourcePom = (config: ResourceConfig) => {
  const { singular, plural, list, add, detail, home } = config;
  const addedIds = config.addedIds ?? ((value) => [value.id]);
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
  const send = async (page: Page, name: string, methods: string[]) => {
    const answer = page.waitForResponse(
      (res) =>
        methods.includes(res.request().method()) &&
        res.url().includes('/apisix/admin/'),
      { timeout: 10000 }
    );
    await button(page, name).click();
    const res = await answer.catch(() => undefined);
    if (!res?.ok()) return undefined;
    const { value } = (await res.json()) as { value: Record<string, string> };
    return addedIds(value, res.url());
  };

  /** The last id that the address of a stored resource names. */
  const idFromUrl = (page: Page) => {
    const parts = new URL(page.url()).pathname.split('/').filter(Boolean);
    const template = detail.split('/').filter(Boolean);
    const offset = parts.length - template.length;
    const at = template.map((p) => p.startsWith('$')).lastIndexOf(true);
    return decodeURIComponent(parts[offset + at] ?? '');
  };

  /** Goes from the page of a resource to the screen that edits it. */
  const editFromHome = async (page: Page) => {
    await uiDetailEdit(page);
    await isDetailPage(page);
  };

  /** Shows the screen that has the id and the actions of the resource. */
  const toHome = async (page: Page) => {
    if (!home) return;
    await isDetailPage(page);
    await go(page, home, pathValues(detail, new URL(page.url()).pathname));
  };

  const startDelete = async (page: Page) => {
    await toHome(page);
    await uiDetailDelete(page);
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
    idFromUrl,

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
    /** Leaves the resource open for editing, as it was. */
    expectId: async (page: Page, id: string) => {
      if (!home) return uiExpectDetailId(page, id);
      const shown = new URL(page.url()).pathname;
      await toHome(page);
      await uiExpectDetailId(page, id);
      await uiGoto(
        page,
        shown.replace(/^\/ui/, '') as FileRouteTypes['to']
      );
      await isDetailPage(page);
    },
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
    /**
     * Goes to the list through the navigation, as a user does. A drawer that is
     * open covers the navigation, so it is closed first.
     */
    backToList: async (page: Page) => {
      const drawer = page.getByRole('dialog', {
        name: new RegExp(`^(Add|Edit) ${singular}$`),
      });
      if ((await drawer.count()) > 0) {
        await button(page, 'Cancel').click();
        await expect(drawer).toBeHidden();
      }
      await page.getByRole('link', { name: plural, exact: true }).click();
    },
    openFromList: async (page: Page, name: string | RegExp) => {
      await getRow(page, name).getByRole('link').first().click();
      if (home) await editFromHome(page);
    },
    deleteFromList: async (page: Page, name: string | RegExp) => {
      await uiRowMenuDelete(page, getRow(page, name));
      await confirmDelete(page);
    },

    // adding and changing
    getAddBtn: (page: Page) => button(page, 'Add'),
    /**
     * Adds, checks that the screen says so, and opens what was added. The
     * screen itself goes back to the list, and a spec goes on with the new
     * resource. Nothing follows if the gateway refused it.
     */
    submitAdd: async (page: Page) => {
      const parents = page.url();
      const added = await send(page, 'Add', ['POST', 'PUT']);
      if (!added) return;
      await expect(page).not.toHaveURL(parents);
      await uiHasToastMsg(page, { hasText: `Add ${singular} Successfully` });
      const ids = (
        pathPattern(add, []).exec(new URL(parents).pathname)?.[0] ?? ''
      )
        .split('/')
        .filter(Boolean);
      const above = add
        .split('/')
        .filter(Boolean)
        .flatMap((part, i) => (part.startsWith('$') ? [ids[i]] : []));
      await go(page, detail, [...above, ...added]);
    },
    /** A stored resource is open for editing as soon as it is shown. */
    startEdit: async (page: Page) => {
      await expect(button(page, 'Save')).toBeVisible();
    },
    getSaveBtn: (page: Page) => button(page, 'Save'),
    /** Saves, checks that the screen says so, and opens the resource again. */
    save: async (page: Page) => {
      const shown = page.url();
      if (!(await send(page, 'Save', ['PUT', 'PATCH']))) return;
      await expect(page).not.toHaveURL(shown);
      await uiHasToastMsg(page, { hasText: `Edit ${singular} Successfully` });
      await uiGoto(
        page,
        new URL(shown).pathname.replace(/^\/ui/, '') as FileRouteTypes['to']
      );
    },
    getCancelBtn: (page: Page) => button(page, 'Cancel'),
    cancel: (page: Page) => button(page, 'Cancel').click(),

    // deleting
    startDelete,
    /** Shows the page of the resource, if it is the editing screen that is. */
    showHome: async (page: Page) => {
      if (pathPattern(detail, []).test(new URL(page.url()).pathname)) {
        await toHome(page);
      }
    },
    getDeleteDialog,
    confirmDelete,
    deleteFromDetail: async (page: Page) => {
      await startDelete(page);
      await confirmDelete(page);
    },
  };
};
