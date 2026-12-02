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
import { uiGoto } from '@e2e/utils/ui';
import { uiIsReadOnlyDetail } from '@e2e/utils/ui/detail';
import { expect, type Page } from '@playwright/test';

const locator = {
  getProtoNavBtn: (page: Page) =>
    page.getByRole('link', { name: 'Protobuf Definitions', exact: true }),
  getAddProtoBtn: (page: Page) =>
    page.getByRole('link', { name: 'Add Protobuf Definition' }),
  getAddBtn: (page: Page) =>
    page.getByRole('button', { name: 'Add', exact: true }),
};

const assert = {
  isIndexPage: async (page: Page) => {
    await expect(page).toHaveURL((url) => url.pathname.endsWith('/protos'));
    const title = page.getByRole('heading', { name: 'Protobuf Definitions' });
    await expect(title).toBeVisible();
  },
  isAddPage: async (page: Page) => {
    await expect(page).toHaveURL((url) => url.pathname.endsWith('/protos/add'));
    const title = page.getByRole('heading', {
      name: 'Add Protobuf Definition',
    });
    await expect(title).toBeVisible();
  },
  isDetailPage: async (page: Page) => {
    await expect(page).toHaveURL((url) =>
      url.pathname.includes('/protos/detail')
    );
    await uiIsReadOnlyDetail(page);
  },
};

const goto = {
  toIndex: (page: Page) => uiGoto(page, '/protos'),
  toAdd: (page: Page) => uiGoto(page, '/protos/add'),
};

export const protosPom = {
  ...locator,
  ...assert,
  ...goto,
};
