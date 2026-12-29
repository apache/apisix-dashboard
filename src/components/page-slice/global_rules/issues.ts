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
import type { RuleIssue } from '@/utils/global-rules';

export const ISSUE_COLORS = {
  duplicate: 'red',
  unavailable: 'red',
  shared: 'orange',
  renamed: 'orange',
  empty: 'gray',
} as const;

export const ISSUE_LABELS = {
  duplicate: 'globalRules.issue.duplicate',
  unavailable: 'globalRules.issue.unavailable',
  shared: 'globalRules.issue.shared',
  renamed: 'globalRules.issue.renamed',
  empty: 'globalRules.issue.empty',
} as const satisfies Record<RuleIssue, string>;
