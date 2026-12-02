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
import { protosPom } from '@e2e/pom/protos';
import { test } from '@e2e/utils/test';
import { expect } from '@playwright/test';

test('a proto file over the size limit is rejected and leaves the content untouched', async ({
  page,
}) => {
  await protosPom.toAdd(page);
  await protosPom.isAddPage(page);

  const content = page.getByLabel('Content', { exact: true });
  await content.fill('syntax = "proto3";');

  await page.locator('input[type="file"]').setInputFiles({
    name: 'too-large.proto',
    mimeType: 'text/plain',
    buffer: Buffer.alloc(11 * 1024 * 1024, 'a'),
  });

  await expect(page.getByText(/file size is too large/i)).toBeVisible();
  await expect(content).toHaveValue('syntax = "proto3";');
});
