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
import { fromEpochSeconds } from '@/utils/format-time';

import { RelativeTime } from './RelativeTime';

/**
 * Text that a user typed, cut to one line with the whole text in its title, so
 * that one long value cannot move the other columns.
 */
export const TableText = ({ value }: { value?: string | number | null }) => {
  if (value === undefined || value === null || value === '') return '-';
  return (
    <span className="block truncate" title={String(value)}>
      {value}
    </span>
  );
};

/** A stored epoch seconds value as a relative time, or a dash. */
export const TableTime = ({ value }: { value: unknown }) => {
  const date = fromEpochSeconds(value);
  return date ? <RelativeTime date={date} /> : '-';
};
