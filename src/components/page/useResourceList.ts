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
  keepPreviousData,
  type QueryKey,
  useQuery,
  type UseQueryOptions,
} from '@tanstack/react-query';
import { useState } from 'react';

import { useListSearch } from '@/hooks/useListSearch';
import type { APISIXListResponse } from '@/types/schema/apisix/type';
import type { PageSearchType } from '@/types/schema/pageSearch';
import { listParams, type SearchField } from '@/utils/list-search';

export type ResourceListOptions<T, K extends QueryKey> = {
  /** The conditions that the Admin API can apply to this resource. */
  fields: readonly SearchField[];
  /** A condition that the page itself sets, as the service of a tab does. */
  fixed?: { service_id?: string };
  queryOptions: (
    params: PageSearchType
  ) => UseQueryOptions<APISIXListResponse<T>, Error, APISIXListResponse<T>, K>;
};

/**
 * What a list page needs: the state in the address and the rows that the Admin
 * API gives for it. The rows that are shown stay while others are asked for and
 * when asking fails. A list that never loaded throws its failure, which the
 * error page of the route takes.
 */
export function useResourceList<T, K extends QueryKey>({
  fields,
  fixed,
  queryOptions,
}: ResourceListOptions<T, K>) {
  const search = useListSearch(fields);
  const query = useQuery({
    ...queryOptions(listParams(search, fixed)),
    placeholderData: keepPreviousData,
  });
  const [last, setLast] = useState(query.data);
  if (query.data && query.data !== last) setLast(query.data);
  const data = query.data ?? last;
  if (query.isError && !data) throw query.error;

  const rows = data?.list ?? [];
  const { page, setPage } = search;
  return {
    fields,
    search,
    rows,
    total: data?.total ?? 0,
    loading: query.isPending || query.isPlaceholderData,
    error: query.isError ? query.error : null,
    retry: () => query.refetch(),
    // The last rows of a page that is not the first are gone: show the page
    // before it, which loads by itself. Otherwise read the list again.
    afterDelete: async (removed?: unknown) => {
      // a single deletion passes its response here, a bulk one its count
      const gone = typeof removed === 'number' ? removed : 1;
      if (rows.length <= gone && page.pageIndex > 0) {
        setPage({ ...page, pageIndex: page.pageIndex - 1 });
        return;
      }
      await query.refetch();
    },
  };
}
