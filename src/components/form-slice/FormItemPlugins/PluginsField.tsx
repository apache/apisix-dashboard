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
import { useSuspenseQuery } from '@tanstack/react-query';
import { difference } from 'rambdax';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
  getPluginsListWithSchemaQueryOptions,
  type NeedPluginSchema,
} from '@/apis/plugins';
import type { APISIXType } from '@/types/schema/apisix';
import { isDisabled, type PluginConf, setDisabled } from '@/utils/global-rules';

import {
  PluginCardList,
  PluginCardListSearch,
  type PluginMode,
} from './PluginCardList';
import { type PluginConfig, PluginEditorDrawer } from './PluginEditorDrawer';
import { SelectPluginsDrawer } from './SelectPluginsDrawer';

export type PluginsFieldProps = Omit<FormItemProps, 'layout'> &
  Partial<NeedPluginSchema> & {
    /** Plugins are listed, and cannot be added, edited or removed. */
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
  const [mode, setMode] = useState<PluginMode>('edit');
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

  // A credential only holds how a consumer is recognised, which cannot be
  // switched off.
  const switchable = schema !== 'consumer_schema';
  const isOn = (name: string) => !isDisabled(rawObject[name] as PluginConf);
  const handleToggle = (name: string) =>
    field.handleChange({
      ...rawObject,
      [name]: setDisabled(rawObject[name] as PluginConf, isOn(name)),
    });

  const handleOpen = useCallback(
    (m: PluginMode, name: string) => {
      setCurPluginName(name);
      setMode(m);
      setEditorOpened(true);
    },
    []
  );

  return (
    <FormItem label={t('form.plugins.label')} {...itemProps}>
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <PluginCardListSearch search={search} setSearch={setSearch} />
          <SelectPluginsDrawer
            plugins={unSelected}
            opened={selectPluginsOpened}
            setOpened={setSelectPluginsOpened}
            onAdd={(name) => handleOpen('add', name)}
            disabled={readOnly}
          />
        </div>
        <PluginCardList
          mode="edit"
          readOnly={readOnly}
          placeholder={t('form.plugins.searchForSelectedPlugins')}
          mah="60vh"
          search={search}
          plugins={selected}
          isOn={isOn}
          onToggle={switchable ? handleToggle : undefined}
          onDelete={handleDelete}
          onEdit={(name) => handleOpen('edit', name)}
        />
        <PluginEditorDrawer
          mode={mode}
          schema={curPluginSchema}
          opened={editorOpened}
          onClose={closeEditor}
          plugin={curPlugin}
          onSave={handleUpdate}
        />
      </div>
    </FormItem>
  );
};
