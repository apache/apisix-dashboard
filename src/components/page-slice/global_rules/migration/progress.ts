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
import type { MigrationPlan } from '@/utils/global-rules-migration';

// It holds the plugin configs, secrets included, so it is kept only while a
// migration is unfinished.
const KEY = 'global_rules:migration';

export type Progress = {
  plan: MigrationPlan;
  done: number;
  /** When the last step was recorded. */
  savedAt: number;
};

export const readProgress = (): Progress | null => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null') as Progress | null;
  } catch {
    return null;
  }
};

export const saveProgress = (progress: Omit<Progress, 'savedAt'>) =>
  localStorage.setItem(
    KEY,
    JSON.stringify({ ...progress, savedAt: Date.now() })
  );

export const clearProgress = () => localStorage.removeItem(KEY);
