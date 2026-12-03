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

import { resourcePom } from './resource';

const pom = resourcePom({
  singular: 'Credential',
  plural: 'Credentials',
  list: '/consumers/$username/credentials',
  add: '/consumers/$username/credentials/add',
  detail: '/consumers/$username/credentials/$id',
});

const getTab = (page: Page) =>
  page.getByRole('tab', { name: 'Credentials', exact: true });

export const credentialsPom = {
  ...pom,
  getCredentialsTab: getTab,
  getAddCredentialBtn: pom.getAddEntryBtn,
  // the list is a tab of the consumer, which has the heading
  isIndexPage: async (page: Page, username?: string) => {
    await pom.expectListUrl(page, ...(username ? [username] : []));
    await expect(getTab(page)).toHaveAttribute('aria-selected', 'true');
  },
};
