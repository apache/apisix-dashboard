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
import { toast } from '@api7/ui-components';
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query';
import { difference } from 'rambdax';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { getServiceQueryOptions } from '@/apis/hooks';
import { getPluginsListWithSchemaQueryOptions } from '@/apis/plugins';
import { patchServiceReq } from '@/apis/services';
import { confirm } from '@/components/confirm/store';
import {
  type PluginConfig,
  PluginEditorDrawer,
} from '@/components/form-slice/FormItemPlugins/PluginEditorDrawer';
import { SelectPluginsDrawer } from '@/components/form-slice/FormItemPlugins/SelectPluginsDrawer';
import { ListEmpty } from '@/components/page/ListEmptyState';
import { matchesPlugin } from '@/components/plugin-cards/assets';
import { PluginTile } from '@/components/plugin-cards/PluginTile';
import { PluginTileGrid } from '@/components/plugin-cards/PluginTileGrid';
import { req } from '@/config/req';
import type { APISIXType } from '@/types/schema/apisix';
import { isDisabled, type PluginConf, setDisabled } from '@/utils/global-rules';

import { toServicePatch, toServiceValues } from './service-values';

type Editing = { mode: 'add' | 'edit'; name: string };

/**
 * The plugins of a stored service. Adding, changing, switching and deleting one
 * each save it at once.
 */
export const ServicePlugins = ({ id }: { id: string }) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { data, refetch } = useSuspenseQuery(getServiceQueryOptions(id));
  const { data: known } = useSuspenseQuery(
    getPluginsListWithSchemaQueryOptions({ schema: 'schema' })
  );
  const plugins = (data.value.plugins ?? {}) as Record<string, object>;
  const names = Object.keys(plugins);

  const [search, setSearch] = useState('');
  const [picking, setPicking] = useState(false);
  const [editing, setEditing] = useState<Editing | null>(null);

  const save = useMutation({
    mutationFn: async (next: Record<string, object>) => {
      const patch = toServicePatch(
        data.value as APISIXType['Service'],
        toServiceValues({
          ...data.value,
          plugins: next,
        } as APISIXType['Service'])
      );
      if (patch) await patchServiceReq(req, id, patch);
    },
    async onSuccess() {
      toast.success(t('info.edit.success', { name: t('services.singular') }));
      await queryClient.invalidateQueries({ queryKey: ['services'] });
      await refetch();
    },
  });

  const remove = async (name: string) => {
    const ok = await confirm({
      title: t('info.delete.title', { name }),
      description: t('info.delete.content', { name }),
      confirmLabel: t('form.btn.delete'),
      cancelLabel: t('form.btn.cancel'),
      destructive: true,
    });
    if (!ok) return;
    const next = { ...plugins };
    delete next[name];
    // the interceptor says why a save was refused
    save.mutate(next);
  };

  const toggle = async (name: string) => {
    const disable = !isDisabled(plugins[name] as PluginConf);
    const label = t(
      disable ? 'globalRules.toggle.disable' : 'globalRules.toggle.enable'
    );
    const ok = await confirm({
      title: t(
        disable
          ? 'globalRules.toggle.disableTitle'
          : 'globalRules.toggle.enableTitle',
        { name }
      ),
      description: t(
        disable
          ? 'form.services.pluginToggle.disableText'
          : 'form.services.pluginToggle.enableText',
        { name }
      ),
      confirmLabel: label,
      cancelLabel: t('form.btn.cancel'),
      destructive: disable,
    });
    if (!ok) return;
    save.mutate({
      ...plugins,
      [name]: setDisabled(plugins[name] as PluginConf, disable),
    });
  };

  const shown = names.filter((name) => matchesPlugin(name, search));

  return (
    <>
      <PluginTileGrid
        resource="services"
        search={search}
        setSearch={setSearch}
        add={
          <SelectPluginsDrawer
            plugins={difference(known.names, names)}
            opened={picking}
            setOpened={setPicking}
            onAdd={(name) => setEditing({ mode: 'add', name })}
            triggerLabel={t('form.plugins.addPlugin')}
          />
        }
        loading={false}
        retry={() => void refetch()}
        total={names.length}
        empty={
          <ListEmpty
            description={
              names.length
                ? t('list.noMatch')
                : t('empty.description', { name: t('form.plugins.label') })
            }
            helperText={
              names.length ? t('list.noMatchHint') : t('list.addHint')
            }
          />
        }
      >
        {shown.map((name) => (
          <PluginTile
            key={name}
            plugin={name}
            toggle={{
              checked: !isDisabled(plugins[name] as PluginConf),
              disabled: save.isPending,
              onToggle: () => void toggle(name),
            }}
            actions={[
              {
                label: t('form.btn.edit'),
                onClick: () => setEditing({ mode: 'edit', name }),
              },
              {
                label: t('form.btn.delete'),
                destructive: true,
                onClick: () => void remove(name),
              },
            ]}
          />
        ))}
      </PluginTileGrid>
      <PluginEditorDrawer
        mode={editing?.mode ?? 'edit'}
        schema={
          editing
            ? ((known.originObj as Record<string, APISIXType['PluginSchema']>)[
                editing.name
              ]?.schema ?? {})
            : {}
        }
        opened={!!editing}
        onClose={() => setEditing(null)}
        plugin={
          (editing
            ? { name: editing.name, config: plugins[editing.name] }
            : {}) as PluginConfig
        }
        onSave={async (plugin) => {
          await save.mutateAsync({ ...plugins, [plugin.name]: plugin.config });
          setPicking(false);
        }}
      />
    </>
  );
};
