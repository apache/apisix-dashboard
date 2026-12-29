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
import { Badge } from '@api7/ui-components';
import { DataTable } from '@api7/ui-components/data-table';
import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';

import { buildCards, type GlobalRuleData } from '@/utils/global-rules';
import {
  type inspect,
  type RuleOutcome,
  ruleOutcomes,
} from '@/utils/global-rules-migration';

import { ISSUE_COLORS, ISSUE_LABELS } from '../issues';

type Cards = ReturnType<typeof buildCards>;
type Row = { ruleId: string; cards: Cards };

/** The rules with something to migrate, each with its cards. */
const toRows = (cards: Cards): Row[] => {
  const byRule = new Map<string, Cards>();
  for (const card of cards) {
    byRule.set(card.ruleId, [...(byRule.get(card.ruleId) ?? []), card]);
  }
  return [...byRule]
    .filter(([, own]) => own.some((c) => c.issues.length > 0))
    .map(([ruleId, own]) => ({ ruleId, cards: own }))
    .sort((a, b) => a.ruleId.localeCompare(b.ruleId));
};

const Count = ({ label, value }: { label: string; value: number }) => (
  <div className="flex min-w-40 flex-1 flex-col gap-1 rounded-md border border-border p-4">
    <dt className="text-sm text-muted-foreground">{label}</dt>
    <dd className="m-0 text-2xl font-semibold">{value}</dd>
  </div>
);

type CheckStepProps = {
  rules: GlobalRuleData[];
  known: ReadonlySet<string>;
  found: ReturnType<typeof inspect>;
};

/** What is in the way of the standard form, one row per rule. */
export const CheckStep = ({ rules, known, found }: CheckStepProps) => {
  const { t } = useTranslation();
  const rows = toRows(buildCards(rules, known));

  const having = ({ cards }: Row, issue: keyof typeof ISSUE_LABELS) =>
    cards.flatMap((c) =>
      c.plugin && c.issues.includes(issue) ? [c.plugin] : []
    );

  const describe = ({ kind, names }: RuleOutcome) =>
    t(`globalRules.migrate.change.${kind}`, { names: names.join(', ') });

  const change = (row: Row) => {
    const duplicates = having(row, 'duplicate');
    const [first, second, third] = ruleOutcomes(
      row.ruleId,
      row.cards.flatMap((c) => c.plugin ?? []),
      having(row, 'unavailable'),
      duplicates
    ).map(describe);
    const text = [second, third].reduce(
      (all, next) =>
        next
          ? t('globalRules.migrate.change.or', {
              first: all,
              second: next.charAt(0).toLocaleLowerCase() + next.slice(1),
            })
          : all,
      first
    );
    return duplicates.length > 1
      ? t('globalRules.migrate.change.partial', { change: text })
      : text;
  };

  const decisions = (row: Row) => {
    const duplicates = having(row, 'duplicate').join(', ');
    const unknown = having(row, 'unavailable').join(', ');
    const lines = [
      row.cards.some((c) => c.issues.includes('empty')) &&
        t('globalRules.migrate.decision.empty'),
      unknown && t('globalRules.migrate.decision.unknown', { names: unknown }),
      duplicates &&
        t('globalRules.migrate.decision.copy', { names: duplicates }),
    ].filter((line): line is string => Boolean(line));
    return lines.length ? lines : [t('globalRules.migrate.decision.none')];
  };

  const columns: ComponentProps<typeof DataTable<Row>>['columns'] = [
    {
      id: 'rule',
      header: t('globalRules.migrate.columns.rule'),
      cell: ({ row }) => (
        <span className="font-medium whitespace-nowrap">
          {row.original.ruleId}
        </span>
      ),
    },
    {
      id: 'plugins',
      header: t('globalRules.migrate.columns.plugins'),
      cell: ({ row }) => (
        <div className="flex flex-wrap gap-1">
          {!row.original.cards[0].plugin && '-'}
          {row.original.cards.map(
            (c) =>
              c.plugin && (
                <code
                  key={c.plugin}
                  className="rounded bg-muted px-1.5 py-0.5 text-xs whitespace-nowrap"
                >
                  {c.plugin}
                </code>
              )
          )}
        </div>
      ),
    },
    {
      id: 'problems',
      header: t('globalRules.migrate.columns.problems'),
      cell: ({ row }) => (
        <div className="flex flex-wrap gap-1">
          {[...new Set(row.original.cards.flatMap((c) => c.issues))].map(
            (i) => (
              <Badge key={i} color={ISSUE_COLORS[i]}>
                {t(ISSUE_LABELS[i])}
              </Badge>
            )
          )}
        </div>
      ),
    },
    {
      id: 'change',
      header: t('globalRules.migrate.columns.change'),
      cell: ({ row }) => (
        <span className="whitespace-normal">{change(row.original)}</span>
      ),
    },
    {
      id: 'decision',
      header: t('globalRules.migrate.columns.decision'),
      cell: ({ row }) => (
        <div className="flex flex-col gap-0.5 whitespace-normal">
          {decisions(row.original).map((line) => (
            <span key={line}>{line}</span>
          ))}
        </div>
      ),
    },
  ];

  if (!rows.length) {
    return <p className="m-0 text-sm">{t('globalRules.migrate.clean')}</p>;
  }
  return (
    <div className="flex flex-col gap-4">
      <p className="m-0 text-sm text-muted-foreground">
        {t('globalRules.migrate.intro')}
      </p>
      <dl className="m-0 flex flex-wrap gap-3">
        <Count
          label={t('globalRules.migrate.count.rules')}
          value={rows.length}
        />
        <Count
          label={t('globalRules.migrate.count.duplicates')}
          value={found.duplicates.length}
        />
        <Count
          label={t('globalRules.migrate.count.unknown')}
          value={found.unknown.length}
        />
        <Count
          label={t('globalRules.migrate.count.empty')}
          value={found.empty.length}
        />
      </dl>
      <DataTable
        columns={columns}
        data={rows}
        getRowId={(row) => row.ruleId}
        hidePagination
        manualPagination
        rowCount={rows.length}
      />
    </div>
  );
};
