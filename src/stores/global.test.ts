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
import { createStore } from 'jotai';
import { afterEach, describe, expect, it, vi } from 'vitest';

// Both settings are written by earlier releases, so an upgrade of the store or
// the i18n library must keep reading them.

const stubStorage = (items: Record<string, string>) => {
  const localStorage = {
    getItem: (key: string) => items[key] ?? null,
    setItem: () => {},
    removeItem: () => {},
  };
  vi.stubGlobal('localStorage', localStorage);
  vi.stubGlobal('window', { localStorage, addEventListener: () => {} });
};

describe('stored settings', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('reads the stored admin key', async () => {
    stubStorage({ 'settings:adminKey': '"abc"' });
    const { adminKeyAtom } = await import('./global');
    expect(createStore().get(adminKeyAtom)).toBe('abc');
  });

  it('starts in the stored language', async () => {
    stubStorage({ 'settings:lang': 'zh' });
    await import('@/config/i18n');
    const { default: i18n } = await import('i18next');
    expect(i18n.language).toBe('zh');
  });
});
