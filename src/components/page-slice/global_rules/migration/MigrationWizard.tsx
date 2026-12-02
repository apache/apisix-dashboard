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
import {
  Alert,
  AlertDescription,
  Button,
  Checkbox,
  Progress,
  Skeleton,
  Steps,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@api7/ui-components';
import { useIsMutating, useMutation } from '@tanstack/react-query';
import { useBlocker } from '@tanstack/react-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { confirm } from '@/components/confirm/store';
import {
  type Decisions,
  deletions,
  errorMessage,
  fits,
  inspect,
  type MigrationPlan,
  type MigrationResult,
  outOfPlace,
  planMigration,
  putBack,
  runMigration,
} from '@/utils/global-rules-migration';

import { useGlobalRules, writeRule } from '../useGlobalRules';
import { CheckStep } from './CheckStep';
import { DecideStep } from './DecideStep';
import { DeletedList } from './DeletedList';
import { Panel } from './Panel';
import { PlanPreview, StepList } from './PlanView';
import { clearProgress, readProgress, saveProgress } from './progress';

const STEPS = [
  'check',
  'decide',
  'preview',
  'backup',
  'run',
  'result',
] as const;

// tells a run apart from other writes, also after the page was left
const RUNNING = ['global_rules', 'migration'];

const download = (plan: MigrationPlan) => {
  const list = Object.entries(plan.start).map(([id, plugins]) => ({
    id,
    plugins,
  }));
  const url = URL.createObjectURL(
    new Blob([JSON.stringify({ list }, null, 2)], { type: 'application/json' })
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = 'global-rules-backup.json';
  link.click();
  URL.revokeObjectURL(url);
};

export const MigrationWizard = () => {
  const { t, i18n } = useTranslation();
  const { data, readRules, refetch } = useGlobalRules();
  const [step, setStep] = useState(0);
  const [decisions, setDecisions] = useState<Decisions>({
    keep: {},
    unknown: {},
    empty: {},
  });
  const [plan, setPlan] = useState<MigrationPlan | null>(null);
  // read on every render, since a run that was left behind changes it too
  const saved = readProgress();
  const [, setForgotten] = useState(0);
  const forget = () => {
    clearProgress();
    setForgotten((n) => n + 1);
  };
  const [rulesChanged, setRulesChanged] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [done, setDone] = useState(0);
  const [result, setResult] = useState<MigrationResult | null>(null);

  const io = { read: readRules, write: writeRule };
  const run = useMutation({
    mutationKey: RUNNING,
    mutationFn: (v: { plan: MigrationPlan; from: number; resume: boolean }) =>
      runMigration(
        v.plan,
        v.from,
        {
          ...io,
          onProgress: (next) => {
            saveProgress({ plan: v.plan, done: next });
            setDone(next);
          },
        },
        { resume: v.resume }
      ),
    onSuccess(outcome) {
      // with nothing left out of its rule there is nothing to come back to
      if (outcome.ok || outcome.restored) clearProgress();
      setResult(outcome);
      setStep(STEPS.indexOf('result'));
    },
    onSettled: refetch,
  });
  const restore = useMutation({
    mutationKey: RUNNING,
    mutationFn: () => putBack(saved!.plan, saved!.done, io),
    onSuccess(lost) {
      if (!lost.length) clearProgress();
    },
    onSettled: refetch,
  });
  const busy = run.isPending || restore.isPending;
  const running = useIsMutating({ mutationKey: RUNNING }) > 0;
  const shouldBlockFn = useCallback(
    async () =>
      !(await confirm({
        title: t('globalRules.migrate.leaveTitle'),
        description: t('globalRules.migrate.leave'),
        confirmLabel: t('globalRules.migrate.leaveConfirm'),
        cancelLabel: t('form.btn.cancel'),
      })),
    [t]
  );
  useBlocker({ disabled: !busy, enableBeforeUnload: busy, shouldBlockFn });

  if (!data) return <Skeleton className="h-60 w-full" />;
  const start = (next: MigrationPlan, from: number, resume = false) => {
    setPlan(next);
    setDone(from);
    setResult(null);
    setStep(STEPS.indexOf('run'));
    run.mutate({ plan: next, from, resume });
  };
  // a record may be old, or the dashboard may reach another gateway by now
  const confirmRecord = (title: string) =>
    confirm({
      title,
      description: t('globalRules.migrate.confirmRecord', {
        time: new Date(saved!.savedAt).toLocaleString(i18n.language),
      }),
      confirmLabel: title,
      cancelLabel: t('form.btn.cancel'),
    });

  // a run that was left behind is still writing
  if (running && !busy) {
    return (
      <Alert variant="info">
        <AlertDescription>
          {t('globalRules.migrate.stillRunning')}
        </AlertDescription>
      </Alert>
    );
  }

  if (saved && !run.isPending && !result) {
    const out = outOfPlace(saved.plan, saved.done, data.rules);
    const upgraded = data.refusesDuplicates === true;
    const resumable = upgraded && fits(saved.plan, saved.done, data.rules);
    return (
      <Panel title={t('globalRules.migrate.unfinishedTitle')}>
        <Alert variant="warning">
          <AlertDescription>
            {t('globalRules.migrate.unfinished', {
              done: saved.done,
              total: saved.plan.steps.length,
              names: out.map((p) => p.name).join(', ') || '-',
            })}
          </AlertDescription>
        </Alert>
        {!resumable && (
          <p className="m-0 text-sm text-muted-foreground">
            {t(
              upgraded
                ? 'globalRules.migrate.resumeBlocked'
                : 'globalRules.migrate.upgrade'
            )}
          </p>
        )}
        {!!restore.data?.length && (
          <Alert variant="destructive">
            <AlertDescription>
              {t('globalRules.migrate.lost', {
                names: restore.data.join(', '),
              })}
            </AlertDescription>
          </Alert>
        )}
        <StepList plan={saved.plan} done={saved.done} />
        <div className="flex flex-wrap gap-3">
          <Button
            disabled={!resumable || restore.isPending}
            onClick={async () => {
              const ok = await confirmRecord(t('globalRules.migrate.resume'));
              if (ok) start(saved.plan, saved.done, true);
            }}
          >
            {t('globalRules.migrate.resume')}
          </Button>
          <Button
            variant="outline"
            loading={restore.isPending}
            onClick={async () => {
              const ok = await confirmRecord(t('globalRules.migrate.putBack'));
              if (ok) restore.mutate();
            }}
          >
            {t('globalRules.migrate.putBack')}
          </Button>
          <Button variant="outline" onClick={() => download(saved.plan)}>
            {t('globalRules.migrate.download')}
          </Button>
          <Button
            variant="destructive"
            disabled={restore.isPending}
            onClick={async () => {
              const ok = await confirm({
                title: t('globalRules.migrate.forget'),
                description: t('globalRules.migrate.forgetHint'),
                confirmLabel: t('globalRules.migrate.forget'),
                cancelLabel: t('form.btn.cancel'),
                destructive: true,
              });
              if (ok) forget();
            }}
          >
            {t('globalRules.migrate.forget')}
          </Button>
        </div>
      </Panel>
    );
  }

  // a run and its result stay in sight whatever the version header says now
  if (data.refusesDuplicates !== true && !run.isPending && !result) {
    return (
      <Alert variant="warning">
        <AlertDescription>{t('globalRules.migrate.upgrade')}</AlertDescription>
      </Alert>
    );
  }

  const known = new Set(data.names);
  const found = inspect(data.rules, known);
  const secrets = (name: string) =>
    (data.originObj[name]?.schema as { encrypt_fields?: string[] } | undefined)
      ?.encrypt_fields ?? [];

  // the plan is made from the rules as they are when it is shown
  const preview = async () => {
    const rules = await readRules();
    try {
      setPlan(planMigration(rules, known, decisions));
      setDownloaded(false);
      setConfirmed(false);
      setRulesChanged(false);
      setStep(STEPS.indexOf('preview'));
    } catch {
      // the rules changed, so that a choice is missing or not possible now
      setDecisions({ ...decisions, keep: {} });
      setRulesChanged(true);
    }
  };

  const nav = (
    next: { disabled?: boolean; onClick: () => void },
    label = t('globalRules.migrate.next'),
    why?: string
  ) => (
    <div className="flex justify-end gap-3">
      {step > 0 && (
        <Button variant="outline" onClick={() => setStep(step - 1)}>
          {t('globalRules.migrate.previous')}
        </Button>
      )}
      {why ? (
        // a disabled button gets no pointer, so its wrapper has the tooltip
        <Tooltip>
          <TooltipTrigger render={<span tabIndex={0} />}>
            <Button {...next}>{label}</Button>
          </TooltipTrigger>
          <TooltipContent>{why}</TooltipContent>
        </Tooltip>
      ) : (
        <Button {...next}>{label}</Button>
      )}
    </div>
  );

  const removes = (next: MigrationPlan) => {
    const { plugins, emptyRules } = deletions(next);
    return plugins.length + emptyRules.length > 0;
  };
  const ready = (next: MigrationPlan) =>
    downloaded && (confirmed || !removes(next));

  const missing = (next: MigrationPlan) => {
    if (ready(next)) return undefined;
    if (!removes(next)) return t('globalRules.migrate.backup.required');
    return downloaded
      ? t('globalRules.migrate.backup.confirmOnly')
      : t('globalRules.migrate.backup.requiredConfirm');
  };

  const outcomeText = (outcome: MigrationResult) => {
    if (outcome.ok) return t('globalRules.migrate.success');
    if (outcome.rejected) {
      return t('globalRules.migrate.rejected', {
        id: outcome.rejected,
        message: errorMessage(outcome.error),
      });
    }
    return [
      outcome.changed
        ? t('globalRules.migrate.changed', { id: outcome.changed })
        : t('globalRules.migrate.failed', {
            message: errorMessage(outcome.error),
          }),
      t(
        outcome.restored
          ? 'globalRules.migrate.restored'
          : 'globalRules.migrate.notRestored'
      ),
      outcome.lost?.length
        ? t('globalRules.migrate.lost', { names: outcome.lost.join(', ') })
        : '',
    ].join(' ');
  };

  const name = STEPS[step];
  return (
    <div className="flex flex-col gap-6">
      <Steps
        current={step}
        items={STEPS.map((key) => ({
          key,
          title: t(`globalRules.migrate.steps.${key}`),
        }))}
      />
      {name === 'check' && (
        <>
          <CheckStep rules={data.rules} known={known} found={found} />
          {nav({
            disabled:
              !found.nonStandard.length &&
              !found.unknown.length &&
              !found.empty.length &&
              !found.duplicates.length,
            onClick: () => setStep(1),
          })}
        </>
      )}
      {name === 'decide' && (
        <>
          {rulesChanged && (
            <Alert variant="warning">
              <AlertDescription>
                {t('globalRules.migrate.rulesChanged')}
              </AlertDescription>
            </Alert>
          )}
          <DecideStep
            rules={data.rules}
            found={found}
            decisions={decisions}
            setDecisions={setDecisions}
            encryptFields={secrets}
          />
          {nav({
            disabled: !found.duplicates.every(
              (d) => decisions.keep[d.plugin] !== undefined
            ),
            onClick: () => void preview(),
          })}
        </>
      )}
      {name === 'preview' && plan && (
        <>
          <PlanPreview plan={plan} encryptFields={secrets} />
          {nav({ disabled: !plan.steps.length, onClick: () => setStep(3) })}
        </>
      )}
      {name === 'backup' && plan && (
        <>
          <Panel title={t('globalRules.migrate.backup.title')}>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border p-4 text-sm">
              <span>
                {t('globalRules.migrate.backup.file', {
                  count: Object.keys(plan.start).length,
                })}
              </span>
              <Button
                variant="outline"
                onClick={() => {
                  download(plan);
                  setDownloaded(true);
                }}
              >
                {t('globalRules.migrate.download')}
              </Button>
            </div>
            <Alert variant="warning">
              <AlertDescription>
                {t('globalRules.migrate.backup.secrets')}
              </AlertDescription>
            </Alert>
            <ul className="m-0 flex list-disc flex-col gap-1 pl-5 text-sm">
              <li>
                {t('globalRules.migrate.backup.writes', {
                  count: plan.steps.length,
                })}
              </li>
              {plan.moved.length > 0 && (
                <li>
                  {t('globalRules.migrate.backup.inactive', {
                    names: plan.moved.join(', '),
                  })}
                </li>
              )}
            </ul>
            <DeletedList plan={plan} encryptFields={secrets} />
            {removes(plan) && (
              <label className="flex items-center gap-2 text-sm">
                <Checkbox checked={confirmed} onCheckedChange={setConfirmed} />
                {t('globalRules.migrate.deleted.confirm')}
              </label>
            )}
            {!ready(plan) && (
              <p className="m-0 text-sm text-muted-foreground">
                {missing(plan)}
              </p>
            )}
          </Panel>
          {nav(
            { disabled: !ready(plan), onClick: () => start(plan, 0) },
            t('globalRules.migrate.start'),
            missing(plan)
          )}
        </>
      )}
      {name === 'run' && plan && (
        <Panel title={t('globalRules.migrate.runningTitle')}>
          <p className="m-0 text-sm" role="status">
            {t('globalRules.migrate.running', {
              done,
              total: plan.steps.length,
            })}
          </p>
          <Progress
            aria-label={t('globalRules.migrate.runningTitle')}
            value={(done / plan.steps.length) * 100}
          />
          <StepList plan={plan} done={done} />
        </Panel>
      )}
      {name === 'result' && plan && result && (
        <Panel title={t('globalRules.migrate.resultTitle')}>
          <Alert variant={result.ok ? 'success' : 'destructive'}>
            <AlertDescription>{outcomeText(result)}</AlertDescription>
          </Alert>
          <StepList plan={plan} done={done} />
          {found.nonStandard.length +
            found.empty.length +
            found.duplicates.length >
            0 && (
            <p className="m-0 text-sm">
              {t('globalRules.migrate.impact.remaining', {
                names: [
                  ...new Set([
                    ...found.nonStandard,
                    ...found.empty,
                    ...found.duplicates.flatMap((d) => d.ruleIds),
                  ]),
                ].join(', '),
              })}
            </p>
          )}
          {!result.ok && (
            <Button
              className="self-start"
              onClick={() => {
                setResult(null);
                setStep(0);
              }}
            >
              {t('globalRules.migrate.again')}
            </Button>
          )}
        </Panel>
      )}
    </div>
  );
};
