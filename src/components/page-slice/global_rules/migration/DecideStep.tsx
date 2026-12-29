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
import { Checkbox, RadioGroup, RadioGroupItem } from '@api7/ui-components';
import { type ReactNode, useId } from 'react';
import { useTranslation } from 'react-i18next';

import { redactByPaths } from '@/components/form-slice/FormItemPlugins/redact';
import type { GlobalRuleData } from '@/utils/global-rules';
import type { Decisions, inspect } from '@/utils/global-rules-migration';

const NONE = 'none';
const rule = (id: string) => `rule:${id}`;

const Choice = (props: {
  value: string;
  label: string;
  /** What choosing this removes for good. */
  deletes?: string;
  children?: ReactNode;
}) => {
  const id = useId();
  return (
    <label className="flex min-w-64 flex-1 flex-col gap-2 rounded-md border border-border p-3 text-sm">
      <span className="flex items-center gap-2 font-medium">
        <RadioGroupItem
          value={props.value}
          aria-label={props.label}
          aria-describedby={props.deletes ? id : undefined}
        />
        {props.label}
      </span>
      {props.children}
      {props.deletes && (
        <span id={id} className="mt-auto text-xs text-destructive-text">
          {props.deletes}
        </span>
      )}
    </label>
  );
};

type DecideStepProps = {
  rules: GlobalRuleData[];
  found: ReturnType<typeof inspect>;
  decisions: Decisions;
  setDecisions: (next: Decisions) => void;
  encryptFields: (plugin: string) => string[];
};

/** The choices that only the user can make. Nothing is chosen beforehand. */
export const DecideStep = (props: DecideStepProps) => {
  const { rules, found, decisions, setDecisions, encryptFields } = props;
  const { t } = useTranslation();
  const left = new Set(
    found.unknown
      .map((u) => u.ruleId)
      .filter((id) => decisions.unknown[id] !== 'drop')
  );

  return (
    <div className="flex flex-col gap-6">
      {found.unknown.map(({ ruleId, plugins }) => (
        <fieldset key={ruleId} className="m-0 flex flex-col gap-2 border-0 p-0">
          <legend className="mb-2 text-sm font-semibold">
            {t('globalRules.migrate.unknown', {
              id: ruleId,
              names: plugins.join(', '),
            })}
          </legend>
          <RadioGroup
            className="flex flex-row flex-wrap gap-3"
            value={decisions.unknown[ruleId] ?? 'leave'}
            onValueChange={(value) => {
              // a rule that is left limits which copies can be kept
              setDecisions({
                ...decisions,
                keep: {},
                unknown: {
                  ...decisions.unknown,
                  [ruleId]: value as 'drop' | 'leave',
                },
              });
            }}
          >
            <Choice value="leave" label={t('globalRules.migrate.leaveRule')} />
            <Choice
              value="drop"
              label={t('globalRules.migrate.dropUnknown')}
              deletes={t('globalRules.migrate.deletes.plugins', {
                names: plugins.join(', '),
              })}
            />
          </RadioGroup>
        </fieldset>
      ))}
      {found.duplicates.map(({ plugin, ruleIds }) => {
        const fixed = ruleIds.filter((id) => left.has(id));
        // choosing removes the other copies, except those of rules that are left
        const deletes = (kept?: string) => {
          const ids = ruleIds.filter((id) => id !== kept && !left.has(id));
          return ids.length
            ? t('globalRules.migrate.deletes.copies', { ids: ids.join(', ') })
            : undefined;
        };
        const choice = decisions.keep[plugin];
        return (
          <fieldset
            key={plugin}
            className="m-0 flex flex-col gap-2 border-0 p-0"
          >
            <legend className="mb-2 text-sm font-semibold">
              {t('globalRules.migrate.duplicateTitle', { name: plugin })}
            </legend>
            <p className="m-0 text-xs text-muted-foreground">
              {t('globalRules.migrate.duplicateHint')}
            </p>
            <RadioGroup
              className="flex flex-row flex-wrap items-stretch gap-3"
              aria-label={plugin}
              value={
                choice === undefined
                  ? ''
                  : choice === null
                    ? NONE
                    : rule(choice)
              }
              onValueChange={(value) =>
                setDecisions({
                  ...decisions,
                  keep: {
                    ...decisions.keep,
                    [plugin]:
                      value === NONE
                        ? null
                        : String(value).slice('rule:'.length),
                  },
                })
              }
            >
              {(fixed.length ? fixed : ruleIds).map((id) => (
                <Choice
                  key={id}
                  value={rule(id)}
                  label={t('globalRules.migrate.keepCopy', { id })}
                  deletes={deletes(id)}
                >
                  <pre className="m-0 max-h-40 overflow-auto rounded bg-muted p-2 text-xs">
                    {JSON.stringify(
                      redactByPaths(
                        rules.find((r) => r.id === id)?.plugins?.[plugin] ?? {},
                        encryptFields(plugin)
                      ),
                      null,
                      2
                    )}
                  </pre>
                </Choice>
              ))}
              {!fixed.length && (
                <Choice
                  value={NONE}
                  label={t('globalRules.migrate.removeAll')}
                  deletes={deletes()}
                />
              )}
            </RadioGroup>
          </fieldset>
        );
      })}
      {found.empty.map((id) => (
        <label key={id} className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={decisions.empty[id] !== 'leave'}
            onCheckedChange={(checked) =>
              setDecisions({
                ...decisions,
                empty: {
                  ...decisions.empty,
                  [id]: checked ? 'delete' : 'leave',
                },
              })
            }
          />
          {t('globalRules.migrate.deleteEmpty', { id })}
        </label>
      ))}
      {!found.unknown.length &&
        !found.duplicates.length &&
        !found.empty.length && (
          <p className="m-0 text-sm text-muted-foreground">
            {t('globalRules.migrate.nothingToDecide')}
          </p>
        )}
    </div>
  );
};
