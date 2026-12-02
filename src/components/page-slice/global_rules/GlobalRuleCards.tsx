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
import { Alert, AlertDescription, toast } from '@api7/ui-components';
import { useMutation } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { RouteLinkBtn } from '@/components/Btn';
import { confirm } from '@/components/confirm/store';
import {
  type PluginConfig,
  PluginEditorDrawer,
} from '@/components/form-slice/FormItemPlugins/PluginEditorDrawer';
import { SelectPluginsDrawer } from '@/components/form-slice/FormItemPlugins/SelectPluginsDrawer';
import { matchesPlugin } from '@/components/plugin-cards/assets';
import { PluginTile } from '@/components/plugin-cards/PluginTile';
import { PluginTileGrid } from '@/components/plugin-cards/PluginTileGrid';
import {
  buildCards,
  type Dropped,
  type GlobalRuleData,
  isDisabled,
  planRemove,
  planSave,
  type PluginConf,
  type RuleCard,
  type RuleStep,
  setDisabled,
} from '@/utils/global-rules';

import { ISSUE_COLORS, ISSUE_LABELS } from './issues';
import { readProgress } from './migration/progress';
import { DeleteSharedDialog, DuplicateDialog } from './RuleDialogs';
import { useGlobalRules, writeSteps } from './useGlobalRules';

type Target = { ruleId: string; plugin: string };
type Editor = Target & { mode: 'add' | 'edit' | 'view'; config: PluginConf };
type Intent = 'edit' | 'toggle';

export const GlobalRuleCards = () => {
  const { t } = useTranslation();
  const { data, error, refetch, readRules } = useGlobalRules();
  const [search, setSearch] = useState('');
  const [selecting, setSelecting] = useState(false);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [duplicate, setDuplicate] = useState<{
    plugin: string;
    intent: Intent;
  } | null>(null);
  const [shared, setShared] = useState<Target | null>(null);
  const write = useMutation({
    mutationFn: writeSteps,
    // a write of several steps may fail in the middle
    onSettled: refetch,
  });

  const rules = data?.rules ?? [];
  const known = new Set(data?.names);
  const cards = data ? buildCards(rules, known) : [];
  const schemaOf = (name?: string) =>
    (name
      ? (data?.originObj[name]?.schema as object | undefined)
      : undefined) ?? {};
  const secretsOf = (name: string) =>
    (schemaOf(name) as { encrypt_fields?: string[] }).encrypt_fields ?? [];
  const duplicates = [
    ...new Set(
      cards.filter((c) => c.issues.includes('duplicate')).map((c) => c.plugin!)
    ),
  ];
  const nonStandard = cards.some((c) => c.issues.length > 0);
  const unfinished = readProgress() !== null;
  const effect =
    data?.refusesDuplicates === true
      ? t('globalRules.effect.notRun')
      : data?.refusesDuplicates === false
        ? t('globalRules.effect.runTwice')
        : t('globalRules.effect.unknown');

  const done = (
    key: 'info.add.success' | 'info.edit.success' | 'info.delete.success',
    name: string
  ) => toast.success(t(key, { name }));
  const gone = (plugin: string) =>
    toast.error(t('globalRules.gone', { name: plugin }));

  const ask = (
    title: string,
    description: string,
    confirmLabel: string,
    destructive = false
  ) =>
    confirm({
      title,
      description,
      confirmLabel,
      cancelLabel: t('form.btn.cancel'),
      destructive,
    });

  const droppedText = (dropped: Dropped[]) =>
    dropped.length
      ? t('globalRules.dropped', {
          names: dropped.map((d) => d.plugin).join(', '),
        })
      : '';

  const closeEditor = () => {
    setEditorOpen(false);
    setSelecting(false);
  };
  const openEditor = (next: Editor) => {
    setEditor(next);
    setEditorOpen(true);
  };

  // `false` keeps the editor open with what was typed
  const save = async ({ config }: PluginConfig) => {
    if (!editor) return false;
    const { ruleId, plugin, mode } = editor;
    const now = await readRules();
    const next = config as PluginConf;
    if (mode === 'add') {
      if (now.some((r) => r.plugins?.[plugin] !== undefined)) {
        toast.error(t('globalRules.exists', { name: plugin }));
        return false;
      }
      if (now.some((r) => r.id === ruleId)) {
        toast.error(t('globalRules.idTaken', { id: ruleId }));
        return false;
      }
      await write.mutateAsync([
        { op: 'put', ruleId, plugins: { [plugin]: next } },
      ]);
      done('info.add.success', plugin);
      return true;
    }
    const plan = planSave(now, known, ruleId, plugin, next);
    if (!plan) {
      gone(plugin);
      return true;
    }
    if (plan.clash.length) {
      toast.error(t('globalRules.clash', { names: plan.clash.join(', ') }));
      return false;
    }
    if (plan.copies.length || plan.dropped.length) {
      const copies = plan.copies.length
        ? `${t('globalRules.duplicate.remove', { ids: plan.copies.join(', ') })} ${effect}`
        : '';
      const ok = await ask(
        t('globalRules.confirmSave', { name: plugin }),
        [copies, droppedText(plan.dropped)].filter(Boolean).join(' '),
        t('form.btn.save')
      );
      if (!ok) return false;
    }
    await write.mutateAsync(plan.steps);
    done('info.edit.success', plugin);
    return true;
  };

  const toggle = async ({ ruleId, plugin }: Target) => {
    const card = cards.find((c) => c.ruleId === ruleId && c.plugin === plugin)!;
    const disable = !isDisabled(card.config);
    const preview = planSave(rules, known, ruleId, plugin, card.config);
    if (!preview) return;
    if (preview.clash.length) {
      toast.error(t('globalRules.clash', { names: preview.clash.join(', ') }));
      return;
    }
    const copies = preview.copies.length
      ? `${t('globalRules.duplicate.remove', { ids: preview.copies.join(', ') })} ${effect}`
      : '';
    const label = t(
      disable ? 'globalRules.toggle.disable' : 'globalRules.toggle.enable'
    );
    const ok = await ask(
      t(
        disable
          ? 'globalRules.toggle.disableTitle'
          : 'globalRules.toggle.enableTitle',
        { name: plugin }
      ),
      [
        t(
          disable
            ? 'globalRules.toggle.disableText'
            : 'globalRules.toggle.enableText',
          { name: plugin, id: ruleId }
        ),
        copies,
        droppedText(preview.dropped),
      ]
        .filter(Boolean)
        .join(' '),
      label,
      disable
    );
    if (!ok) return;
    const now = await readRules();
    const config = now.find((r) => r.id === ruleId)?.plugins?.[plugin];
    const plan =
      config &&
      planSave(now, known, ruleId, plugin, setDisabled(config, disable));
    if (!plan) return gone(plugin);
    await write.mutateAsync(plan.steps);
    done('info.edit.success', plugin);
  };

  const edit = async ({ ruleId, plugin }: Target) => {
    const now = await readRules();
    const config = now.find((r) => r.id === ruleId)?.plugins?.[plugin];
    if (!config) return gone(plugin);
    openEditor({ mode: 'edit', ruleId, plugin, config });
  };

  // errors of requests are already reported, and the cards are read again
  const run = (task: () => Promise<unknown>) => {
    task().catch((e) => {
      if (!isAxiosError(e)) throw e;
    });
  };

  const start = (card: RuleCard, intent: Intent) => {
    const target = { ruleId: card.ruleId, plugin: card.plugin! };
    if (card.issues.includes('duplicate'))
      return setDuplicate({ plugin: target.plugin, intent });
    run(() => (intent === 'edit' ? edit(target) : toggle(target)));
  };

  const remove = async (
    steps: (now: GlobalRuleData[]) => RuleStep[] | undefined,
    name: string
  ) => {
    const next = steps(await readRules());
    if (!next) return gone(name);
    await write.mutateAsync(next);
    done('info.delete.success', name);
  };

  const askDelete = async (card: RuleCard) => {
    const { ruleId, plugin } = card;
    if (plugin && card.issues.includes('shared'))
      return setShared({ ruleId, plugin });
    const name = plugin ?? ruleId;
    const ok = await ask(
      t('info.delete.title', { name }),
      t('globalRules.deleteRule', { id: ruleId }),
      t('form.btn.delete'),
      true
    );
    if (!ok) return;
    await remove((now) => {
      if (plugin) return planRemove(now, known, ruleId, plugin)?.steps;
      const rule = now.find((r) => r.id === ruleId);
      // a rule that got a plugin meanwhile is not the empty one any more
      return rule && !Object.keys(rule.plugins ?? {}).length
        ? [{ op: 'delete', ruleId }]
        : undefined;
    }, name);
  };

  const tile = (card: RuleCard) => {
    const { ruleId, plugin, issues, blockedBy, config } = card;
    const unavailable = issues.includes('unavailable');
    const neighbours = cards.filter(
      (c) =>
        c.ruleId === ruleId &&
        c.plugin !== plugin &&
        c.issues.includes('duplicate')
    );
    const notes = [
      unavailable && t('globalRules.note.unavailable'),
      !unavailable &&
        blockedBy.length > 0 &&
        t('globalRules.note.drops', { names: blockedBy.join(', ') }),
      !unavailable &&
        data?.refusesDuplicates !== false &&
        neighbours.length > 0 &&
        t('globalRules.note.blocked', {
          names: neighbours.map((c) => c.plugin).join(', '),
        }),
    ].filter((note): note is string => Boolean(note));
    const labels = issues
      .filter((i) => i !== 'empty')
      .map((i) => t(ISSUE_LABELS[i]));
    return (
      <PluginTile
        key={`${ruleId}/${plugin ?? ''}`}
        plugin={plugin}
        title={plugin ?? t('globalRules.card.empty')}
        noDescription={plugin ? undefined : t('globalRules.card.noPlugins')}
        ruleId={ruleId}
        status={
          issues.length
            ? {
                text: [
                  labels.join(', '),
                  t('globalRules.card.rule', { id: ruleId }),
                ]
                  .filter(Boolean)
                  .join(' · '),
                tone: issues.some(
                  (i) => ISSUE_COLORS[i] === ISSUE_COLORS.duplicate
                )
                  ? 'danger'
                  : labels.length
                    ? 'warning'
                    : 'muted',
                details: notes,
              }
            : undefined
        }
        toggle={
          plugin
            ? {
                checked: !isDisabled(config),
                disabled: unavailable,
                onToggle: () => start(card, 'toggle'),
              }
            : undefined
        }
        actions={[
          ...(plugin
            ? [
                {
                  label: t('form.btn.view'),
                  onClick: () =>
                    openEditor({ mode: 'view', ruleId, plugin, config }),
                },
              ]
            : []),
          ...(plugin && !unavailable
            ? [
                {
                  label: t('form.btn.edit'),
                  onClick: () => start(card, 'edit'),
                },
              ]
            : []),
          {
            label: t('form.btn.delete'),
            destructive: true,
            onClick: () => run(() => askDelete(card)),
          },
        ]}
      />
    );
  };

  const used = new Set(cards.map((c) => c.plugin));
  const sharedRule = shared && rules.find((r) => r.id === shared.ruleId);

  return (
    <>
      {duplicates.length > 0 && (
        <Alert variant="destructive" className="mb-3">
          <AlertDescription>
            {t('globalRules.alert.duplicate', { names: duplicates.join(', ') })}{' '}
            {effect}
          </AlertDescription>
        </Alert>
      )}
      {(nonStandard || unfinished) && (
        <Alert
          variant="warning"
          className="mb-3 items-center py-1.5 [&>svg]:mt-0"
        >
          <AlertDescription className="flex flex-wrap items-center gap-3">
            <span>
              {unfinished
                ? t('globalRules.alert.unfinished')
                : t('globalRules.alert.nonStandard')}
              {data?.refusesDuplicates !== true &&
                ` ${t('globalRules.migrate.upgrade')}`}
            </span>
            {(unfinished || data?.refusesDuplicates === true) && (
              <RouteLinkBtn to="/global_rules/migrate" size="sm">
                {t('globalRules.migrate.open')}
              </RouteLinkBtn>
            )}
          </AlertDescription>
        </Alert>
      )}
      <PluginTileGrid
        resource="globalRules"
        search={search}
        setSearch={setSearch}
        loading={!data}
        error={error?.message}
        retry={refetch}
        total={cards.length}
        add={
          <SelectPluginsDrawer
            triggerLabel={t('form.plugins.addPlugin')}
            plugins={(data?.names ?? []).filter((name) => !used.has(name))}
            opened={selecting}
            setOpened={setSelecting}
            disabled={!data}
            onAdd={(plugin) =>
              openEditor({ mode: 'add', ruleId: plugin, plugin, config: {} })
            }
          />
        }
      >
        {cards.filter((c) => matchesPlugin(c.plugin ?? '', search)).map(tile)}
      </PluginTileGrid>
      {editor && (
        <PluginEditorDrawer
          mode={editor.mode}
          schema={schemaOf(editor.plugin)}
          opened={editorOpen}
          onClose={closeEditor}
          plugin={{ name: editor.plugin, config: editor.config }}
          onSave={save}
        />
      )}
      {duplicate && (
        <DuplicateDialog
          plugin={duplicate.plugin}
          copies={cards.filter((c) => c.plugin === duplicate.plugin)}
          encryptFields={secretsOf(duplicate.plugin)}
          effect={effect}
          onClose={() => setDuplicate(null)}
          onPick={(ruleId) => {
            const target = { ruleId, plugin: duplicate.plugin };
            setDuplicate(null);
            run(() =>
              duplicate.intent === 'edit' ? edit(target) : toggle(target)
            );
          }}
        />
      )}
      {shared && sharedRule && (
        <DeleteSharedDialog
          plugin={shared.plugin}
          ruleId={shared.ruleId}
          plugins={Object.keys(sharedRule.plugins ?? {})}
          dropped={
            planRemove(rules, known, shared.ruleId, shared.plugin)?.dropped.map(
              (d) => d.plugin
            ) ?? []
          }
          onClose={() => setShared(null)}
          onRemove={() =>
            run(async () => {
              await remove(
                (now) =>
                  planRemove(now, known, shared.ruleId, shared.plugin)?.steps,
                shared.plugin
              );
              setShared(null);
            })
          }
          onDeleteRule={() =>
            run(async () => {
              await remove(
                () => [{ op: 'delete', ruleId: shared.ruleId }],
                shared.ruleId
              );
              setShared(null);
            })
          }
        />
      )}
    </>
  );
};
