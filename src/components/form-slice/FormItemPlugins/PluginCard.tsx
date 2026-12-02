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
import { Button } from '@api7/ui-components';
import { useTranslation } from 'react-i18next';

import { confirm } from '@/components/confirm/store';

import { PluginDocsLink } from './PluginDocsLink';

export type PluginCardProps = {
  name: string;
  desc?: string;
  mode: 'add' | 'edit' | 'view';
  onAdd?: (name: string) => void;
  onEdit?: (name: string) => void;
  onDelete?: (name: string) => void;
  onView?: (name: string) => void;
};

export const PluginCard = (props: PluginCardProps) => {
  const { name, desc, mode, onAdd, onEdit, onView, onDelete } = props;
  const { t } = useTranslation();
  return (
    <div
      className="rounded-md border border-border p-4"
      data-testid={`plugin-${name}`}
    >
      <div className="-mx-4 -mt-4 flex items-center justify-between gap-2 border-b border-border px-4 py-2">
        <span className="font-medium">{name}</span>
        <PluginDocsLink name={name} />
      </div>

      {desc && <p className="m-0 mt-2 text-sm text-muted-foreground">{desc}</p>}

      <div className="mt-4 flex items-center justify-end gap-2">
        {mode === 'add' && (
          <Button size="sm" variant="secondary" onClick={() => onAdd?.(name)}>
            {t('form.btn.add')}
          </Button>
        )}
        {mode === 'view' && (
          <Button size="sm" variant="secondary" onClick={() => onView?.(name)}>
            {t('form.btn.view')}
          </Button>
        )}
        {mode === 'edit' && (
          <>
            <Button size="sm" variant="secondary" onClick={() => onEdit?.(name)}>
              {t('form.btn.edit')}
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="text-destructive-text"
              onClick={async () => {
                const ok = await confirm({
                  title: t('info.delete.title', { name }),
                  description: t('info.delete.content', { name }),
                  confirmLabel: t('form.btn.delete'),
                  cancelLabel: t('form.btn.cancel'),
                  destructive: true,
                });
                if (ok) onDelete?.(name);
              }}
            >
              {t('form.btn.delete')}
            </Button>
          </>
        )}
      </div>
    </div>
  );
};
