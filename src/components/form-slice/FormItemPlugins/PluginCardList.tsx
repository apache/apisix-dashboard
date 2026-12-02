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
import { Button, Input, InputGroup } from '@api7/ui-components';
import { X } from 'lucide-react';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { PluginCard, type PluginCardProps } from './PluginCard';

type PluginCardListSearchProps = {
  placeholder?: string;
  search: string;
  setSearch: (search: string) => void;
};
export const PluginCardListSearch = (props: PluginCardListSearchProps) => {
  const { placeholder, search, setSearch } = props;
  const { t } = useTranslation();
  return (
    <InputGroup className="grow">
      <Input
        placeholder={placeholder || t('form.search')}
        aria-label={placeholder || t('form.search')}
        value={search}
        onValueChange={(value) => setSearch(value)}
      />
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label={t('a11y.clearSearch')}
        onClick={() => setSearch('')}
      >
        <X aria-hidden="true" />
      </Button>
    </InputGroup>
  );
};

type PluginListItemProps = Pick<
  PluginCardProps,
  'onAdd' | 'onEdit' | 'onDelete' | 'onView' | 'mode'
> & {
  name: string;
};
const PluginListItem = (props: PluginListItemProps) => {
  const { mode, name, onAdd, onEdit, onDelete, onView } = props;
  return (
    <li>
      <PluginCard
        mode={mode}
        name={name}
        onAdd={() => onAdd?.(name)}
        onEdit={() => onEdit?.(name)}
        onDelete={() => onDelete?.(name)}
        onView={() => onView?.(name)}
      />
    </li>
  );
};

const PluginListItems = (props: { list: PluginListItemProps[] }) => {
  const { list } = props;
  return (
    <>
      {list.map((option) => (
        <PluginListItem key={option.name} {...option} />
      ))}
    </>
  );
};

export type PluginCardListProps = Omit<PluginListItemProps, 'name'> &
  {
    placeholder?: string;
    cols?: number;
    h?: number | string;
    mah?: number | string;
    search: string;
    plugins: string[];
  };

export const PluginCardList = (props: PluginCardListProps) => {
  const { search = '', cols = 3, h, mah, plugins } = props;
  const { mode, onAdd, onEdit, onDelete, onView } = props;
  const { t } = useTranslation();

  const list = useMemo(() => {
    const query = search.toLowerCase().trim();
    const matched = !query
      ? plugins
      : plugins.filter((d) => d.toLowerCase().includes(query));
    return matched.map((name) => ({
      name,
      mode,
      onAdd,
      onEdit,
      onDelete,
      onView,
    }));
  }, [search, plugins, mode, onAdd, onEdit, onDelete, onView]);

  return (
    <div
      className="mt-4 overflow-y-auto"
      style={{ height: h, maxHeight: mah }}
    >
      {!list.length ? (
        <p className="m-0 py-2 text-center text-muted-foreground">
          {t('noData')}
        </p>
      ) : (
        <ul
          className="m-0 grid list-none gap-4 p-0"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        >
          <PluginListItems list={list} />
        </ul>
      )}
    </div>
  );
};
