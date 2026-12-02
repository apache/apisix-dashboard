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
import { useQuery } from '@tanstack/react-query';

import { putGlobalRuleReq } from '@/apis/global_rules';
import { getPluginsListWithSchemaQueryOptions } from '@/apis/plugins';
import { API_GLOBAL_RULES, SKIP_INTERCEPTOR_HEADER } from '@/config/constant';
import { req } from '@/config/req';
import type { APISIXType } from '@/types/schema/apisix';
import {
  type GlobalRuleData,
  type PluginConf,
  type RuleStep,
  serverRefusesDuplicates,
} from '@/utils/global-rules';

/** All global rules, and what the `Server` header says about the gateway. */
const getRules = async () => {
  // without a page the Admin API gives every rule, which the checks need
  const res = await req.get<unknown, APISIXType['RespGlobalRuleList']>(
    API_GLOBAL_RULES
  );
  return {
    rules: res.data.list.map((item) => item.value as GlobalRuleData),
    refusesDuplicates: serverRefusesDuplicates(
      res.headers.server as string | undefined
    ),
  };
};

/** Writes the plugins of a rule, or deletes it when there are none. */
export const writeRule = async (
  id: string,
  plugins?: Record<string, PluginConf>,
  /** The caller reads a refusal itself, so no notification tells it. */
  quiet = false
) => {
  if (!plugins) return req.delete(`${API_GLOBAL_RULES}/${id}`);
  return putGlobalRuleReq(
    req,
    { id, plugins } as APISIXType['GlobalRulePut'],
    quiet ? { headers: { [SKIP_INTERCEPTOR_HEADER]: ['400'] } } : undefined
  );
};

export const writeSteps = async (steps: RuleStep[]) => {
  for (const step of steps) {
    await writeRule(step.ruleId, step.op === 'put' ? step.plugins : undefined);
  }
};

export const useGlobalRules = () => {
  const rules = useQuery({
    queryKey: ['global_rules', 'all'],
    queryFn: getRules,
  });
  const plugins = useQuery(
    getPluginsListWithSchemaQueryOptions({ schema: 'schema' })
  );
  const error = rules.error ?? plugins.error;
  const data =
    rules.data && plugins.data ? { ...rules.data, ...plugins.data } : undefined;
  // without a first load there is nothing to show but the error
  if (error && !data) throw error;
  return {
    data,
    error,
    refetch: () => {
      void rules.refetch();
      void plugins.refetch();
    },
    /** The rules as they are now, for a write that must not undo others. */
    readRules: async () => {
      const res = await rules.refetch({ throwOnError: true });
      return res.data!.rules;
    },
  };
};
