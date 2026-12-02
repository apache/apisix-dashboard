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
const DAY_MS = 86_400_000;
const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['day', DAY_MS],
  ['hour', 3_600_000],
  ['minute', 60_000],
  ['second', 1000],
];

// A time closer than this to now is "now", so a thing that was made a moment
// ago does not say "0 seconds ago".
const JUST_NOW_MS = 10_000;

/** "10 seconds ago" or "in 3 days", in the largest unit that fits. */
export function relativeTime(
  date: Date,
  locale: string,
  now = Date.now()
): string {
  const relative = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  const diff = date.getTime() - now;
  if (Math.abs(diff) < JUST_NOW_MS) return relative.format(0, 'second');
  for (const [unit, size] of UNITS) {
    if (Math.abs(diff) >= size || unit === 'second') {
      return relative.format(Math.trunc(diff / size), unit);
    }
  }
  return '';
}

export function formatDateTime(date: Date, locale: string): string {
  return date.toLocaleString(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

/** The Date of a stored epoch seconds value, or null for anything else. */
export function fromEpochSeconds(value: unknown): Date | null {
  const n = Number(value);
  if (value === null || value === undefined || value === '') return null;
  return Number.isFinite(n) && n > 0 ? new Date(n * 1000) : null;
}
