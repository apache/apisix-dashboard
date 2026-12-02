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
import { Alert, AlertDescription, Button, Skeleton } from '@api7/ui-components';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { PluginCardListSearch } from '@/components/form-slice/FormItemPlugins/PluginCardList';
import { ListEmptyState } from '@/components/page/ListEmptyState';

type PluginTileGridProps = {
  resource: 'globalRules' | 'pluginMetadata' | 'services';
  /** Replaces the empty state of the resource. */
  empty?: ReactNode;
  search: string;
  setSearch: (search: string) => void;
  add: ReactNode;
  loading: boolean;
  /** A load that failed while there is something to keep on screen. */
  error?: string;
  retry: () => void;
  /** The number of cards before the search. */
  total: number;
  children: ReactNode[];
};

// as many columns of at least 20rem as fit, and never more than six: the
// second term of `max` is a sixth of the row without its five gaps
const GRID =
  'm-0 grid list-none grid-cols-[repeat(auto-fill,minmax(max(20rem,calc((100%-5rem)/6)),1fr))] gap-4 p-0';

// As many skeletons as the widest grid has columns, with the rows after the
// first one cut off, fill exactly one row at any width.
const MOST_COLUMNS = 6;
const ONE_ROW = 'grid-rows-1 auto-rows-[0px] gap-y-0 overflow-hidden';

/** The toolbar and the cards of a page of plugins. */
export const PluginTileGrid = (props: PluginTileGridProps) => {
  const { resource, search, setSearch, add, loading, error, retry } = props;
  const { total, children } = props;
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-3">
      {error && (
        <Alert variant="destructive">
          <AlertDescription className="flex flex-wrap items-center gap-2">
            {error}
            <Button variant="link" size="sm" onClick={retry}>
              {t('error.retry')}
            </Button>
          </AlertDescription>
        </Alert>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PluginCardListSearch
          placeholder={t('pluginCards.search')}
          search={search}
          setSearch={setSearch}
          className="w-80 max-w-full"
        />
        {add}
      </div>
      {loading ? (
        <ul className={`${GRID} ${ONE_ROW}`} aria-busy="true">
          {Array.from({ length: MOST_COLUMNS }, (_, i) => (
            <li key={i}>
              <Skeleton className="h-37 w-full" />
            </li>
          ))}
        </ul>
      ) : children.length > 0 ? (
        <ul className={GRID}>{children}</ul>
      ) : (
        (props.empty ?? (
          <ListEmptyState resource={resource} filtered={total > 0} />
        ))
      )}
    </div>
  );
};
