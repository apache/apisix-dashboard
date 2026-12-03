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
import { uiChooseUpstreamSource } from '@e2e/pom/form';
import { pluginsPom } from '@e2e/pom/plugins';
import { routesPom } from '@e2e/pom/routes';
import { servicesPom } from '@e2e/pom/services';
import { upstreamsPom } from '@e2e/pom/upstreams';
import { randomId } from '@e2e/utils/common';
import { e2eReq } from '@e2e/utils/req';
import { test } from '@e2e/utils/test';
import { uiFillMonacoEditor, uiGetMonacoEditor, } from '@e2e/utils/ui';
import { uiChooseRef, uiExpectRef } from '@e2e/utils/ui/ref';
import { uiExpectUri,uiFillUri } from '@e2e/utils/ui/tags';
import { uiAddNode, uiNodeRow, uiSelectOption } from '@e2e/utils/ui/upstreams-form';
import { expect } from '@playwright/test';

import { deleteAllRoutes } from '@/apis/routes';
import { deleteAllServices } from '@/apis/services';
import { deleteAllUpstreams } from '@/apis/upstreams';
import type { APISIXType } from '@/types/schema/apisix';

test.afterAll(async () => {
  await deleteAllRoutes(e2eReq);
  await deleteAllServices(e2eReq);
  await deleteAllUpstreams(e2eReq);
});

test('can create upstream -> service -> route', async ({ page }) => {
  const selectPluginsBtn = page.getByRole('button', {
    name: 'Select Plugins',
  });
  const selectPluginsDialog = page.getByRole('dialog', {
    name: 'Select Plugins',
  });

  /**
   * 1. Create Upstream
   * Name: HTTPBIN Server
   * Node
   * Host:Port: httpbin.org:443
   * Scheme: HTTPS
   */
  const upstream: Partial<APISIXType['Upstream']> = {
    // will be set in test
    id: undefined,
    name: randomId('HTTPBIN Server'),
    scheme: 'https',
    nodes: [{ host: 'httpbin.org', port: 443 }],
  };

  await test.step('create upstream', async () => {
    // Navigate to the upstream list page
    await upstreamsPom.toIndex(page);
    await upstreamsPom.isIndexPage(page);

    // Click the add upstream button
    await upstreamsPom.getAddUpstreamBtn(page).click();
    await upstreamsPom.isAddPage(page);

    // Fill in basic fields
    await page.getByRole('textbox', { name: 'Name', exact: true }).fill(upstream.name);

    await uiAddNode(page, {
      host: upstream.nodes[0].host,
      port: upstream.nodes[0].port,
    });

    await uiSelectOption(page, 'Scheme', upstream.scheme);

    // Submit the form
    await upstreamsPom.submitAdd(page);
    await upstreamsPom.isDetailPage(page);
    const id = upstreamsPom.idFromUrl(page);

    // Set id to upstream
    upstream.id = id;

    // Verify the upstream name
    const name = page.getByRole('textbox', { name: 'Name', exact: true });
    await expect(name).toHaveValue(upstream.name);

    // Verify scheme
    const schemeField = page.getByRole('combobox', {
      name: 'Scheme',
      exact: true,
    });
    await expect(schemeField).toContainText(upstream.scheme);
  });

  /**
   * 2. Create Service
   * Name: HTTPBIN Service
   * Upstream: Reference the upstream created above
   * Plugins: Enable limit-count with custom configuration
   */
  const servicePluginName = 'limit-count';
  const service = {
    // will be set in test
    id: undefined,
    name: randomId('HTTPBIN Service'),
    upstream_id: upstream.id,
    plugins: {
      [servicePluginName]: {
        count: 10,
        time_window: 60,
        rejected_code: 429,
        key: 'remote_addr',
        policy: 'local',
      },
    },
  } satisfies Partial<APISIXType['Service']>;

  await test.step('create service', async () => {
    // upstream id should be set
    expect(service.upstream_id).not.toBeUndefined();

    // Navigate to the services list page
    await servicesPom.toIndex(page);
    await servicesPom.isIndexPage(page);

    // Click the add service button
    await servicesPom.getAddServiceBtn(page).click();
    await servicesPom.isAddPage(page);

    // Fill in basic fields
    await page.getByRole('textbox', { name: 'Name', exact: true }).first().fill(service.name);

    // Select upstream
    await uiChooseUpstreamSource(page, 'reference');
    await uiChooseRef(page, 'Upstream ID', upstream.id);

    // Add plugins
    await selectPluginsBtn.click();

    // Search for plugin
    const selectPluginsDialog = page.getByRole('dialog', {
      name: 'Select Plugins',
    });
    const searchInput = selectPluginsDialog.getByPlaceholder('Search');
    await searchInput.fill(servicePluginName);

    // Add the plugin
    await pluginsPom.pick(selectPluginsDialog, servicePluginName);

    // Configure the plugin
    const addPluginDialog = pluginsPom.getAddDialog(page);
    const pluginEditor = await uiGetMonacoEditor(page, addPluginDialog);

    // Add plugin configuration
    await uiFillMonacoEditor(
      page,
      pluginEditor,
      JSON.stringify(service.plugins?.[servicePluginName])
    );

    // Add the plugin
    await pluginsPom.confirmAdd(addPluginDialog);
    await expect(addPluginDialog).toBeHidden();

    // Verify the plugin was added
    const pluginsSection = pluginsPom.getSection(page);
    await expect(
      pluginsSection.getByTestId(`plugin-${servicePluginName}`)
    ).toBeVisible();

    // Submit the form
    await servicesPom.submitAdd(page);
    await servicesPom.isDetailPage(page);
    const id = servicesPom.idFromUrl(page);

    // Set id to service
    service.id = id;

    // Verify the service name
    const name = page.getByRole('textbox', { name: 'Name', exact: true }).first();
    await expect(name).toHaveValue(service.name);
  });

  /**
   * 3. Create Route
   * Name: Generate UUID
   * Uri: /uuid
   * Methods: GET
   * Service: Reference the service created above
   * Plugins: Enable CORS plugin with custom configuration (constraint allow_origins = "httpbin.local")
   */
  const routePluginName = 'cors';
  const route: Partial<APISIXType['Route']> = {
    name: randomId('Generate UUID'),
    uri: '/uuid',
    methods: ['GET'],
    service_id: service.id,
    plugins: {
      [routePluginName]: {
        allow_origins: 'https://httpbin.local:80',
      },
    },
  };

  await test.step('create route', async () => {
    // service id should be set
    expect(route.service_id).not.toBeUndefined();

    // Navigate to the route list page
    await routesPom.toIndex(page);
    await routesPom.isIndexPage(page);

    // Click the add route button
    await routesPom.getAddRouteBtn(page).click();
    await routesPom.isAddPage(page);

    // Fill in basic fields
    await page.getByRole('textbox', { name: 'Name', exact: true }).first().fill(route.name);
    await uiFillUri(page, route.uri);

    // Select HTTP methods
    await page.getByRole('combobox', { name: 'HTTP Methods' }).click();
    await page.getByRole('option', { name: 'GET' }).click();
    await page.keyboard.press('Escape');

    // Select service reference
    await uiChooseRef(page, 'Service ID', service.id);

    // Add plugins
    await selectPluginsBtn.click();

    // Search for plugin
    const searchInput = selectPluginsDialog.getByPlaceholder('Search');
    await searchInput.fill(routePluginName);

    // Add the plugin
    await pluginsPom.pick(selectPluginsDialog, routePluginName);

    // Configure the plugin
    const addPluginDialog = pluginsPom.getAddDialog(page);
    const pluginEditor = await uiGetMonacoEditor(page, addPluginDialog);

    // Add plugin configuration
    await uiFillMonacoEditor(
      page,
      pluginEditor,
      JSON.stringify(route.plugins?.[routePluginName])
    );

    // Add the plugin
    await pluginsPom.confirmAdd(addPluginDialog);
    await expect(addPluginDialog).toBeHidden();

    // Verify the plugin was added
    const pluginsSection = pluginsPom.getSection(page);
    await expect(
      pluginsSection.getByTestId(`plugin-${routePluginName}`)
    ).toBeVisible();

    // Submit the form
    await routesPom.submitAdd(page);

    // Verify we're on the route detail page
    await routesPom.isDetailPage(page);

    // Verify the route name
    const name = page.getByRole('textbox', { name: 'Name', exact: true }).first();
    await expect(name).toHaveValue(route.name);
  });

  /**
   * 4. Verification
   * Ensure all created values exist
   */
  await test.step('verify all created resources', async () => {
    // Verify upstream exists in list
    await upstreamsPom.toIndex(page);
    await upstreamsPom.isIndexPage(page);
    await expect(page.getByRole('link', { name: upstream.name })).toBeVisible();

    // Verify service exists in list
    await page.getByRole('link', { name: 'Services' }).click();
    await expect(page.getByRole('heading', { name: 'Services' })).toBeVisible();
    await expect(page.getByRole('link', { name: service.name })).toBeVisible();

    // Verify route exists in list
    await routesPom.toIndex(page);
    await routesPom.isIndexPage(page);
    await expect(page.getByRole('link', { name: route.name })).toBeVisible();

    // Navigate to route detail to verify service and plugin
    await routesPom.openFromList(page, route.name!);
    await routesPom.isDetailPage(page);

    // Verify URI
    await uiExpectUri(page, route.uri);

    // Verify HTTP methods
    const methods = page
      .getByRole('combobox', { name: 'HTTP Methods' })
      .locator('..');
    await expect(methods).toContainText('GET');

    // Verify CORS plugin is present
    await expect(page.getByTestId('plugin-cors')).toBeVisible();

    // Verify service id is present
    await uiExpectRef(page, 'Service ID', service.name);

    // Navigate to service detail to verify upstream and plugin
    await servicesPom.toIndex(page);
    await servicesPom.isIndexPage(page);
    await servicesPom.openFromList(page, service.name!);

    // Verify service name is present
    await expect(
      page.getByRole('textbox', { name: 'Name', exact: true }).first()
    ).toHaveValue(service.name);

    // Verify upstream id is present
    await servicesPom.toUpstreamTab(page, service.id);
    await uiExpectRef(page, 'Upstream ID', upstream.name);

    // Verify limit-count plugin is present
    await servicesPom.toPluginsTab(page, service.id);
    await expect(page.getByTestId(`plugin-${servicePluginName}`)).toBeVisible();

    // Navigate to upstream detail to verify nodes
    await upstreamsPom.toIndex(page);
    await upstreamsPom.isIndexPage(page);
    await upstreamsPom.openFromList(page, upstream.name!);

    // Verify nodes are present
    await expect(uiNodeRow(page, upstream.nodes[0].host)).toBeVisible();

    // Verify upstream name is present
    await expect(
      page.getByRole('textbox', { name: 'Name', exact: true })
    ).toHaveValue(upstream.name);
  });
});
