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
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from '@api7/ui-components';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
  PluginCardList,
  type PluginCardListProps,
  PluginCardListSearch,
} from './PluginCardList';

export type SelectPluginsDrawerProps = Pick<PluginCardListProps, 'plugins'> & {
  schema?: object;
} & {
  onAdd: (name: string) => void;
  opened: boolean;
  setOpened: (open: boolean) => void;
  disabled?: boolean;
  triggerLabel?: string;
};
/**
 * The button is not rendered when disabled, but the drawer stays mounted, so
 * that the order of the drawers does not change.
 */
export const SelectPluginsDrawer = (props: SelectPluginsDrawerProps) => {
  const { plugins, onAdd, opened, setOpened, disabled = false } = props;
  const { t } = useTranslation();
  const [search, setSearch] = useState('');

  return (
    <>
      {/* This drawer only picks a plugin to add: there are no unsaved edits to
          protect, so Escape closes it like any other dialog. */}
      <Drawer open={opened} onOpenChange={setOpened}>
        <DrawerContent size="lg" closeLabel={t('a11y.close')}>
          <DrawerHeader>
            <DrawerTitle>{t('form.plugins.selectPlugins.title')}</DrawerTitle>
            <PluginCardListSearch search={search} setSearch={setSearch} />
          </DrawerHeader>
          <DrawerBody>
            <PluginCardList
              mode="add"
              cols={2}
              search={search}
              onAdd={onAdd}
              plugins={plugins}
            />
          </DrawerBody>
        </DrawerContent>
      </Drawer>
      {!disabled && (
        <Button onClick={() => setOpened(true)}>
          {props.triggerLabel ?? t('form.plugins.selectPlugins.title')}
        </Button>
      )}
    </>
  );
};
