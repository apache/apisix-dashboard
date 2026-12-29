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
/** The config of one plugin of a global rule. */
export type PluginConf = Record<string, unknown>;

export type GlobalRuleData = {
  id: string;
  plugins?: Record<string, PluginConf>;
};

/**
 * What is not as it should be. A global rule should have one plugin and carry
 * its name.
 * - `duplicate`: other rules have the plugin as well.
 * - `unavailable`: the gateway has no such plugin.
 * - `shared`: the rule has other plugins.
 * - `renamed`: the rule has this plugin only, under another name.
 * - `empty`: the rule has no plugin.
 */
export type RuleIssue =
  'duplicate' | 'unavailable' | 'shared' | 'renamed' | 'empty';

/** One plugin of one rule, or a rule without any. */
export type RuleCard = {
  ruleId: string;
  plugin?: string;
  config: PluginConf;
  issues: RuleIssue[];
  /**
   * The unknown plugins beside this one. The Admin API refuses to write a rule
   * with such a plugin, so saving this one drops them.
   */
  blockedBy: string[];
};

export type RuleStep =
  | { op: 'put'; ruleId: string; plugins: Record<string, PluginConf> }
  | { op: 'delete'; ruleId: string };

export type Dropped = { ruleId: string; plugin: string };

export type RulePlan = { steps: RuleStep[]; dropped: Dropped[] };

const pluginsOf = (rule: GlobalRuleData) => Object.entries(rule.plugins ?? {});

export const buildCards = (
  rules: readonly GlobalRuleData[],
  known: ReadonlySet<string>
): RuleCard[] => {
  const count = new Map<string, number>();
  for (const rule of rules) {
    for (const [name] of pluginsOf(rule)) {
      count.set(name, (count.get(name) ?? 0) + 1);
    }
  }
  const cards = rules.flatMap((rule): RuleCard[] => {
    const all = pluginsOf(rule);
    if (all.length === 0) {
      return [
        { ruleId: rule.id, config: {}, issues: ['empty'], blockedBy: [] },
      ];
    }
    return all.map(([plugin, config]) => {
      const issues: RuleIssue[] = [];
      if ((count.get(plugin) ?? 0) > 1) issues.push('duplicate');
      if (!known.has(plugin)) issues.push('unavailable');
      if (all.length > 1) issues.push('shared');
      else if (rule.id !== plugin) issues.push('renamed');
      return {
        ruleId: rule.id,
        plugin,
        config,
        issues,
        blockedBy: all
          .map(([name]) => name)
          .filter((name) => name !== plugin && !known.has(name)),
      };
    });
  });
  // a rule without a plugin has no name to sort by, so it goes last
  return cards.sort(
    (a, b) =>
      Number(!a.plugin) - Number(!b.plugin) ||
      (a.plugin ?? '').localeCompare(b.plugin ?? '') ||
      a.ruleId.localeCompare(b.ruleId)
  );
};

// What to write so that a rule has these plugins. Unknown ones cannot be
// written, and a rule left without a plugin is deleted.
const writeRule = (
  ruleId: string,
  plugins: [string, PluginConf][],
  known: ReadonlySet<string>
): RulePlan => {
  const kept = plugins.filter(([name]) => known.has(name));
  const dropped = plugins
    .filter(([name]) => !known.has(name))
    .map(([plugin]) => ({ ruleId, plugin }));
  const step: RuleStep =
    kept.length === 0
      ? { op: 'delete', ruleId }
      : { op: 'put', ruleId, plugins: Object.fromEntries(kept) };
  return { steps: [step], dropped };
};

const find = (
  rules: readonly GlobalRuleData[],
  ruleId: string,
  plugin: string
) =>
  rules.find(
    (rule) => rule.id === ruleId && rule.plugins?.[plugin] !== undefined
  );

/** The writes that take a plugin out of a rule, `null` when it is not there. */
export const planRemove = (
  rules: readonly GlobalRuleData[],
  known: ReadonlySet<string>,
  ruleId: string,
  plugin: string
): RulePlan | null => {
  const rule = find(rules, ruleId, plugin);
  if (!rule) return null;
  const rest = pluginsOf(rule).filter(([name]) => name !== plugin);
  return writeRule(ruleId, rest, known);
};

/**
 * The writes that save the config of a plugin in a rule, `null` when the rule
 * no longer has it. Other rules with the plugin lose it first, because the
 * Admin API refuses a plugin that two rules have.
 */
export const planSave = (
  rules: readonly GlobalRuleData[],
  known: ReadonlySet<string>,
  ruleId: string,
  plugin: string,
  config: PluginConf
): (RulePlan & { copies: string[]; clash: string[] }) | null => {
  const rule = find(rules, ruleId, plugin);
  if (!rule) return null;
  const copies = rules
    .filter((r) => r.id !== ruleId && r.plugins?.[plugin] !== undefined)
    .map((r) => r.id);
  const plans = [
    ...copies.map((id) => planRemove(rules, known, id, plugin)!),
    writeRule(
      ruleId,
      pluginsOf(rule).map(([name, conf]) => [
        name,
        name === plugin ? config : conf,
      ]),
      known
    ),
  ];
  const steps = plans.flatMap((plan) => plan.steps);
  return {
    steps,
    dropped: plans.flatMap((plan) => plan.dropped),
    copies,
    // with one write a refusal changes nothing, with more it would stop halfway
    clash: copies.length > 0 ? clashes(rules, steps) : [],
  };
};

// The plugins that two rules would still have, in a rule that is written.
const clashes = (rules: readonly GlobalRuleData[], steps: RuleStep[]) => {
  const after = new Map(rules.map((r) => [r.id, r.plugins ?? {}]));
  for (const step of steps) {
    if (step.op === 'delete') after.delete(step.ruleId);
    else after.set(step.ruleId, step.plugins);
  }
  const found = new Set<string>();
  for (const step of steps) {
    if (step.op !== 'put') continue;
    for (const name of Object.keys(step.plugins)) {
      const elsewhere = [...after].some(
        ([id, plugins]) => id !== step.ruleId && plugins[name] !== undefined
      );
      if (elsewhere) found.add(name);
    }
  }
  return [...found].sort();
};

/**
 * Whether the gateway is 3.15.0 or later, from its `Server` header: from then
 * on it refuses a plugin that two global rules have, and runs neither copy.
 * `undefined` when the header does not tell.
 */
export const serverRefusesDuplicates = (server?: string) => {
  const found = /^APISIX\/(\d+)\.(\d+)/.exec(server ?? '');
  if (!found) return undefined;
  const [major, minor] = [Number(found[1]), Number(found[2])];
  return major > 3 || (major === 3 && minor >= 15);
};

const meta = (config: PluginConf) =>
  (config._meta ?? {}) as Record<string, unknown>;

export const isDisabled = (config: PluginConf) => meta(config).disable === true;

/** The config with the plugin switched off or on, and nothing else changed. */
export const setDisabled = (
  config: PluginConf,
  disabled: boolean
): PluginConf => {
  const nextMeta = { ...meta(config) };
  if (disabled) nextMeta.disable = true;
  else delete nextMeta.disable;
  const next: PluginConf = { ...config, _meta: nextMeta };
  if (Object.keys(nextMeta).length === 0) delete next._meta;
  return next;
};
