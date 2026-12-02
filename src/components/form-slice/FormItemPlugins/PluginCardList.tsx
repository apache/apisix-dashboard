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
import { Input } from '@api7/ui-components';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { confirm } from '@/components/confirm/store';
import { matchesPlugin } from '@/components/plugin-cards/assets';
import {
  PluginTile,
  type TileAction,
} from '@/components/plugin-cards/PluginTile';

type PluginCardListSearchProps = {
  placeholder?: string;
  search: string;
  setSearch: (search: string) => void;
  className?: string;
};
export const PluginCardListSearch = (props: PluginCardListSearchProps) => {
  const { placeholder, search, setSearch, className = 'grow' } = props;
  const { t } = useTranslation();
  return (
    <Input
      type="search"
      placeholder={placeholder || t('form.search')}
      aria-label={placeholder || t('form.search')}
      value={search}
      onValueChange={(value) => setSearch(value)}
      className={className}
    />
  );
};

/** What can be done with the plugins of a list. */
export type PluginMode = 'add' | 'edit';

type Handlers = {
  mode: PluginMode;
  onAdd?: (name: string) => void;
  onEdit?: (name: string) => void;
  onDelete?: (name: string) => void;
  /** The cards say which plugins there are, and offer nothing. */
  readOnly?: boolean;
  /** With these, a card has a switch for its plugin. */
  isOn?: (name: string) => boolean;
  onToggle?: (name: string) => void;
};

export type PluginCardListProps = Handlers & {
  placeholder?: string;
  h?: number | string;
  mah?: number | string;
  search: string;
  plugins: string[];
};

export const PluginCardList = (props: PluginCardListProps) => {
  const { search = '', h, mah, plugins } = props;
  const { mode, onAdd, onEdit, onDelete, readOnly, isOn, onToggle } = props;
  const { t } = useTranslation();

  const list = useMemo(
    () => plugins.filter((name) => matchesPlugin(name, search)),
    [search, plugins]
  );

  const askDelete = async (name: string) => {
    const ok = await confirm({
      title: t('info.delete.title', { name }),
      description: t('info.delete.content', { name }),
      confirmLabel: t('form.btn.delete'),
      cancelLabel: t('form.btn.cancel'),
      destructive: true,
    });
    if (ok) onDelete?.(name);
  };

  const actions = (name: string): TileAction[] => {
    if (mode === 'add') {
      return [{ label: t('form.btn.add'), onClick: () => onAdd?.(name) }];
    }
    if (readOnly) return [];
    return [
      { label: t('form.btn.edit'), onClick: () => onEdit?.(name) },
      {
        label: t('form.btn.delete'),
        destructive: true,
        onClick: () => void askDelete(name),
      },
    ];
  };

  return (
    <div className="mt-4 overflow-y-auto" style={{ height: h, maxHeight: mah }}>
      {!list.length ? (
        <p className="m-0 py-2 text-center text-muted-foreground">
          {t('noData')}
        </p>
      ) : (
        <ul className="m-0 grid list-none grid-cols-2 gap-4 p-0">
          {list.map((name) => (
            <PluginTile
              key={name}
              plugin={name}
              toggle={
                onToggle && !readOnly
                  ? {
                      checked: isOn?.(name) ?? true,
                      onToggle: () => onToggle(name),
                    }
                  : undefined
              }
              actions={actions(name)}
            />
          ))}
        </ul>
      )}
    </div>
  );
};
