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
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@api7/ui-components';
import { useTranslation } from 'react-i18next';

import { redactByPaths } from '@/components/form-slice/FormItemPlugins/redact';
import type { RuleCard } from '@/utils/global-rules';

/** The copies of a plugin that several rules have, to pick the one to keep. */
export const DuplicateDialog = (props: {
  plugin: string;
  copies: RuleCard[];
  encryptFields: string[];
  effect: string;
  onPick: (ruleId: string) => void;
  onClose: () => void;
}) => {
  const { plugin, copies, encryptFields, effect, onPick, onClose } = props;
  const { t } = useTranslation();
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent size="lg" closeLabel={t('a11y.close')}>
        <DialogHeader>
          <DialogTitle>
            {t('globalRules.duplicate.title', { name: plugin })}
          </DialogTitle>
          <DialogDescription>
            {t('globalRules.duplicate.description')} {effect}
          </DialogDescription>
        </DialogHeader>
        <ul className="m-0 flex max-h-[50vh] list-none gap-3 overflow-auto p-0">
          {copies.map((copy) => (
            <li
              key={copy.ruleId}
              data-testid={`copy-${copy.ruleId}`}
              className="flex min-w-64 flex-1 flex-col gap-2 rounded-md border border-border p-3"
            >
              <span
                className="truncate text-sm font-medium"
                title={copy.ruleId}
              >
                {t('globalRules.card.rule', { id: copy.ruleId })}
              </span>
              <pre className="m-0 flex-1 overflow-auto rounded bg-muted p-2 text-xs">
                {JSON.stringify(
                  redactByPaths(copy.config, encryptFields),
                  null,
                  2
                )}
              </pre>
              <Button variant="outline" onClick={() => onPick(copy.ruleId)}>
                {t('globalRules.duplicate.keep')}
              </Button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
};

/** Deleting a plugin that shares its rule: only it, or the rule with all. */
export const DeleteSharedDialog = (props: {
  plugin: string;
  ruleId: string;
  plugins: string[];
  dropped: string[];
  onRemove: () => void;
  onDeleteRule: () => void;
  onClose: () => void;
}) => {
  const { plugin, ruleId, plugins, dropped, onRemove, onDeleteRule, onClose } =
    props;
  const { t } = useTranslation();
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent size="md" closeLabel={t('a11y.close')}>
        <DialogHeader>
          <DialogTitle>{t('info.delete.title', { name: plugin })}</DialogTitle>
          <DialogDescription>
            {t('globalRules.deleteShared.description', {
              id: ruleId,
              names: plugins.join(', '),
            })}
            {dropped.length > 0 &&
              ` ${t('globalRules.dropped', { names: dropped.join(', ') })}`}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t('form.btn.cancel')}
          </Button>
          <Button variant="destructive" onClick={onDeleteRule}>
            {t('globalRules.deleteShared.rule')}
          </Button>
          <Button variant="destructive" onClick={onRemove}>
            {t('globalRules.deleteShared.plugin')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
