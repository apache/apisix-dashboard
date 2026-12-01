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
import { FormItem, type FormItemProps, useFieldContext } from '@api7/ui-components/form';
import { Drawer, Group } from '@mantine/core';
import { useSuspenseQuery } from '@tanstack/react-query';
import { difference } from 'rambdax';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
  getPluginsListWithSchemaQueryOptions,
  type NeedPluginSchema,
} from '@/apis/plugins';
import type { APISIXType } from '@/types/schema/apisix';

import type { PluginCardProps } from './PluginCard';
import { PluginCardList, PluginCardListSearch } from './PluginCardList';
import { type PluginConfig, PluginEditorDrawer } from './PluginEditorDrawer';
import { SelectPluginsDrawer } from './SelectPluginsDrawer';

export type PluginsFieldProps = Omit<FormItemProps, 'layout'> &
  Partial<NeedPluginSchema> & {
    /** Plugins can be viewed but not added, edited or removed. */
    readOnly?: boolean;
  };

/**
 * Edits the `plugins` object of a resource. The form value is the single
 * source of truth: there is no local copy of it, so an update that arrives
 * from elsewhere can never be overwritten by a stale snapshot. Only the
 * transient UI state (the open plugin, the drawers, the search text) lives in
 * the component.
 */
export const PluginsField = (props: PluginsFieldProps) => {
  const { schema = 'schema', readOnly = false, ...itemProps } = props;
  const { t } = useTranslation();
  const field = useFieldContext<Record<string, object> | undefined>();

  // The value is undefined until the first plugin is added.
  const rawObject = useMemo(
    () => (field.state.value ?? {}) as Record<string, object>,
    [field.state.value]
  );
  const selected = useMemo(() => Object.keys(rawObject), [rawObject]);

  const pluginsListReq = useSuspenseQuery(
    getPluginsListWithSchemaQueryOptions({ schema })
  );
  const allPluginNames = pluginsListReq.data.names;
  const pluginSchemaObj = pluginsListReq.data.originObj as Record<
    string,
    APISIXType['PluginSchema']
  >;
  const unSelected = useMemo(
    () => difference(allPluginNames, selected),
    [allPluginNames, selected]
  );

  const [curPluginName, setCurPluginName] = useState<string | null>(null);
  const [mode, setMode] = useState<PluginCardProps['mode']>('edit');
  const [editorOpened, setEditorOpened] = useState(false);
  const [selectPluginsOpened, setSelectPluginsOpened] = useState(false);
  const [search, setSearch] = useState('');

  const curPlugin = useMemo<PluginConfig>(() => {
    if (!curPluginName) return {} as PluginConfig;
    return {
      name: curPluginName,
      config: rawObject[curPluginName],
    } as PluginConfig;
  }, [curPluginName, rawObject]);

  const curPluginSchema = useMemo(() => {
    if (!curPluginName) return {};
    const d = pluginSchemaObj[curPluginName];
    if (!d) return {};
    return d[schema];
  }, [curPluginName, pluginSchemaObj, schema]);

  const closeEditor = useCallback(() => {
    setEditorOpened(false);
    setCurPluginName(null);
  }, []);

  const handleUpdate = useCallback(
    (config: PluginConfig) => {
      field.handleChange({ ...rawObject, [config.name]: config.config });
      setSelectPluginsOpened(false);
      closeEditor();
    },
    [closeEditor, field, rawObject]
  );

  const handleDelete = useCallback(
    (name: string) => {
      const next = { ...rawObject };
      delete next[name];
      field.handleChange(next);
    },
    [field, rawObject]
  );

  const handleOpen = useCallback(
    (m: PluginCardProps['mode'], name: string) => {
      setCurPluginName(name);
      setMode(m);
      setEditorOpened(true);
    },
    []
  );

  return (
    <FormItem label={t('form.plugins.label')} {...itemProps}>
      <Drawer.Stack>
        <Group>
          <PluginCardListSearch search={search} setSearch={setSearch} />
          <SelectPluginsDrawer
            plugins={unSelected}
            opened={selectPluginsOpened}
            setOpened={setSelectPluginsOpened}
            onAdd={(name) => handleOpen('add', name)}
            disabled={readOnly}
          />
        </Group>
        <PluginCardList
          mode={readOnly ? 'view' : 'edit'}
          placeholder={t('form.plugins.searchForSelectedPlugins')}
          mah="60vh"
          search={search}
          plugins={selected}
          onDelete={handleDelete}
          onView={(name) => handleOpen('view', name)}
          onEdit={(name) => handleOpen('edit', name)}
        />
        <PluginEditorDrawer
          mode={readOnly ? 'view' : mode}
          schema={curPluginSchema}
          opened={editorOpened}
          onClose={closeEditor}
          plugin={curPlugin}
          onSave={handleUpdate}
        />
      </Drawer.Stack>
    </FormItem>
  );
};
