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
import { useTranslation } from 'react-i18next';

import { redactByPaths } from '@/components/form-slice/FormItemPlugins/redact';
import { deletions, type MigrationPlan } from '@/utils/global-rules-migration';

type DeletedListProps = {
  plan: MigrationPlan;
  encryptFields: (plugin: string) => string[];
};

/** Everything that is gone for good after the plan, with its config. */
export const DeletedList = ({ plan, encryptFields }: DeletedListProps) => {
  const { t } = useTranslation();
  const { plugins, emptyRules } = deletions(plan);
  if (!plugins.length && !emptyRules.length) return null;
  return (
    <section
      data-testid="deleted-list"
      className="flex flex-col gap-3 rounded-md border border-destructive bg-destructive-subtle p-4 text-sm"
    >
      <h3 className="m-0 text-sm font-semibold text-destructive-text">
        {t('globalRules.migrate.deleted.title')}
      </h3>
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {plugins.map(({ ruleId, plugin, config }) => (
          <li key={`${ruleId}/${plugin}`} className="flex flex-col gap-1">
            <span className="font-medium">
              {t('globalRules.migrate.deleted.plugin', { plugin, id: ruleId })}
            </span>
            <pre className="m-0 max-h-40 overflow-auto rounded bg-card p-2 text-xs">
              {JSON.stringify(
                redactByPaths(config, encryptFields(plugin)),
                null,
                2
              )}
            </pre>
          </li>
        ))}
        {emptyRules.map((id) => (
          <li key={id} className="font-medium">
            {t('globalRules.migrate.deleted.emptyRule', { id })}
          </li>
        ))}
      </ul>
    </section>
  );
};
