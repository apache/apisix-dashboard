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
import { uiGoto, uiHasToastMsg } from '@e2e/utils/ui';
import { expect, type Page } from '@playwright/test';

import { resourcePom } from './resource';

const pom = resourcePom({
  singular: 'Service',
  plural: 'Services',
  list: '/services',
  add: '/services/add',
  detail: '/services/$id/edit',
  home: '/services/$id',
});

/** The pages of one kind of route below a service. The first id is its. */
const belowService = (
  singular: string,
  plural: string,
  segment: 'routes' | 'stream_routes'
) => {
  const nested = resourcePom({
    singular,
    plural,
    list: `/services/$id/${segment}`,
    add: `/services/$id/${segment}/add`,
    detail: `/services/$id/${segment}/$routeId`,
  });
  const getTab = (page: Page) =>
    page.getByRole('tab', { name: plural, exact: true });
  return {
    ...nested,
    getTab,
    // the list is a tab of the service, which has the heading
    isIndexPage: async (page: Page) => {
      await expect(page).toHaveURL((url) =>
        new RegExp(`/services/[^/]+/${segment}/?$`).test(url.pathname)
      );
      await page.waitForLoadState('networkidle');
      await expect(getTab(page)).toHaveAttribute('aria-selected', 'true');
    },
  };
};

export const serviceRoutesPom = belowService('Route', 'Routes', 'routes');
export const serviceStreamRoutesPom = belowService(
  'Stream Route',
  'Stream Routes',
  'stream_routes'
);

/** The upstream and the plugins of a service are saved on tabs of its page. */
const tabs = {
  toUpstreamTab: (page: Page, id: string) =>
    uiGoto(page, '/services/$id/upstream', { id }),
  toPluginsTab: (page: Page, id: string) =>
    uiGoto(page, '/services/$id/plugins', { id }),
  openRoutesTab: async (page: Page) => {
    await pom.showHome(page);
    await serviceRoutesPom.getTab(page).click();
  },
  openStreamRoutesTab: async (page: Page) => {
    await pom.showHome(page);
    await serviceStreamRoutesPom.getTab(page).click();
  },
  saveTab: async (page: Page) => {
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await uiHasToastMsg(page, { hasText: 'Edit Service Successfully' });
  },
};

export const servicesPom = {
  ...pom,
  ...tabs,
  getServiceNavBtn: pom.getNavBtn,
  getAddServiceBtn: pom.getAddEntryBtn,
  getServiceRoutesTab: serviceRoutesPom.getTab,
  getAddRouteBtn: serviceRoutesPom.getAddEntryBtn,
  getServiceStreamRoutesTab: serviceStreamRoutesPom.getTab,
  getAddStreamRouteBtn: serviceStreamRoutesPom.getAddEntryBtn,
  isServiceRoutesPage: serviceRoutesPom.isIndexPage,
  isServiceRouteAddPage: serviceRoutesPom.isAddPage,
  isServiceRouteDetailPage: serviceRoutesPom.isDetailPage,
  isServiceStreamRoutesPage: serviceStreamRoutesPom.isIndexPage,
  isServiceStreamRouteAddPage: serviceStreamRoutesPom.isAddPage,
  isServiceStreamRouteDetailPage: serviceStreamRoutesPom.isDetailPage,
  toServiceRoutes: serviceRoutesPom.toIndex,
  toServiceRouteAdd: serviceRoutesPom.toAdd,
  toServiceStreamRoutes: serviceStreamRoutesPom.toIndex,
  toServiceStreamRouteAdd: serviceStreamRoutesPom.toAdd,
};
