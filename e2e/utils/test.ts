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
import { test as baseTest } from '@playwright/test';

import { getAPISIXConf } from './common';

export type Test = typeof test;

type TestOptions = {
  /**
   * Whether the app starts with the Admin Key already set. The dashboard keeps
   * it in session storage, which Playwright's `storageState` does not cover,
   * so an init script sets it before every page load.
   */
  injectAdminKey: boolean;
};

export const test = baseTest.extend<TestOptions>({
  injectAdminKey: [true, { option: true }],
  page: async ({ baseURL, page, injectAdminKey }, use) => {
    if (injectAdminKey) {
      const { adminKey } = await getAPISIXConf();
      await page.addInitScript((key) => {
        sessionStorage.setItem('settings:adminKey', JSON.stringify(key));
      }, adminKey);
    }
    await page.goto(baseURL);
    await use(page);
  },
});
