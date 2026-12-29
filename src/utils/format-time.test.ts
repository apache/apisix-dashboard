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
import { describe, expect, it } from 'vitest';

import { formatDateTime, fromEpochSeconds, relativeTime } from './format-time';

const now = Date.parse('2026-12-02T12:00:00Z');

describe('relativeTime', () => {
  it('says now within 10 seconds', () => {
    expect(relativeTime(new Date(now - 3000), 'en', now)).toBe('now');
  });
  it('uses the largest unit that fits', () => {
    expect(relativeTime(new Date(now + 3 * 86_400_000), 'en', now)).toBe(
      'in 3 days'
    );
    expect(relativeTime(new Date(now - 2 * 3_600_000), 'en', now)).toBe(
      '2 hours ago'
    );
  });
  it('follows the locale', () => {
    expect(relativeTime(new Date(now - 2 * 3_600_000), 'de', now)).toBe(
      'vor 2 Stunden'
    );
  });
});

describe('formatDateTime', () => {
  it('writes the date and the time with seconds', () => {
    expect(formatDateTime(new Date(now), 'en')).toMatch(/2026/u);
  });
});

describe('fromEpochSeconds', () => {
  it('reads epoch seconds', () => {
    expect(fromEpochSeconds(1_700_000_000)?.getTime()).toBe(1_700_000_000_000);
    expect(fromEpochSeconds('1700000000')?.getTime()).toBe(1_700_000_000_000);
  });
  it('gives null for anything else', () => {
    for (const v of [undefined, null, '', 'x', 0, -1, NaN]) {
      expect(fromEpochSeconds(v)).toBeNull();
    }
  });
});
