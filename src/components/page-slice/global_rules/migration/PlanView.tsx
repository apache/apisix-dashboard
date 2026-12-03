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
import { Alert, AlertDescription, Badge } from '@api7/ui-components';
import { useTranslation } from 'react-i18next';

import {
  isProtective,
  type MigrationPlan,
  type MigrationStep,
} from '@/utils/global-rules-migration';

import { DeletedList } from './DeletedList';

const names = (plugins?: object) =>
  Object.keys(plugins ?? {}).join(', ') || '-';

const useStepText = () => {
  const { t } = useTranslation();
  return ({ ruleId, before, after }: MigrationStep) => {
    if (!after)
      return t('globalRules.migrate.step.delete', {
        id: ruleId,
        names: names(before),
      });
    if (!before)
      return t('globalRules.migrate.step.create', {
        id: ruleId,
        names: names(after),
      });
    return t('globalRules.migrate.step.change', {
      id: ruleId,
      names: names(after),
    });
  };
};

/** The writes of a plan in their order, with how many are done. */
export const StepList = ({
  plan,
  done,
}: {
  plan: MigrationPlan;
  done?: number;
}) => {
  const { t } = useTranslation();
  const text = useStepText();
  return (
    <ol className="m-0 flex list-decimal flex-col gap-1 pl-6 text-sm">
      {plan.steps.map((step, i) => (
        <li key={i}>
          {text(step)}{' '}
          {done !== undefined && i < done && (
            <Badge color="green">{t('globalRules.migrate.done')}</Badge>
          )}
        </li>
      ))}
    </ol>
  );
};

const Rules = ({
  title,
  rules,
}: {
  title: string;
  rules: MigrationPlan['final'];
}) => (
  <section className="flex min-w-64 flex-1 flex-col gap-2 rounded-md border border-border p-3">
    <h3 className="m-0 text-sm font-semibold">{title}</h3>
    <ul className="m-0 flex list-none flex-col gap-1 p-0 text-sm">
      {Object.entries(rules)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([id, plugins]) => (
          <li key={id}>
            <span className="font-medium">{id}</span>: {names(plugins)}
          </li>
        ))}
    </ul>
  </section>
);

/** What a plan does and what it costs, before anything is written. */
export const PlanPreview = ({
  plan,
  encryptFields,
}: {
  plan: MigrationPlan;
  encryptFields: (plugin: string) => string[];
}) => {
  const { t } = useTranslation();
  const protective = plan.moved.filter(isProtective);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start gap-3">
        <Rules title={t('globalRules.migrate.before')} rules={plan.start} />
        <Rules title={t('globalRules.migrate.after')} rules={plan.final} />
      </div>
      <StepList plan={plan} />
      <DeletedList plan={plan} encryptFields={encryptFields} />
      {protective.length > 0 && (
        <Alert variant="destructive">
          <AlertDescription>
            {t('globalRules.migrate.impact.protective', {
              names: protective.join(', '),
            })}
          </AlertDescription>
        </Alert>
      )}
      <ul className="m-0 flex list-disc flex-col gap-1 pl-6 text-sm">
        <li>{t('globalRules.migrate.impact.same')}</li>
        {plan.moved.length > 0 && (
          <li>
            {t('globalRules.migrate.impact.window', {
              names: plan.moved.join(', '),
            })}
          </li>
        )}
        <li>{t('globalRules.migrate.impact.counters')}</li>
        <li>{t('globalRules.migrate.impact.ids')}</li>
        {plan.remaining.length > 0 && (
          <li>
            {t('globalRules.migrate.impact.remaining', {
              names: plan.remaining.join(', '),
            })}
          </li>
        )}
      </ul>
    </div>
  );
};
