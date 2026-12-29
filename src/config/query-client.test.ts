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
import { MutationObserver, QueryObserver } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { queryClient } from './query-client';

const write = (
  mutationFn: () => Promise<unknown>,
  onSuccess?: () => void
) => new MutationObserver(queryClient, { mutationFn, onSuccess }).mutate();

describe('the cache after a write', () => {
  afterEach(() => queryClient.clear());

  it('forgets what nothing reads, before the writer goes on', async () => {
    queryClient.setQueryData(['list'], []);
    const seen = vi.fn();

    await write(
      async () => 'done',
      () => seen(queryClient.getQueryData(['list']))
    );

    expect(seen).toHaveBeenCalledWith(undefined);
  });

  it('keeps what is on screen', async () => {
    queryClient.setQueryData(['detail'], 'shown');
    const unsubscribe = new QueryObserver(queryClient, {
      queryKey: ['detail'],
      queryFn: async () => 'shown',
      staleTime: Infinity,
    }).subscribe(() => {});

    await write(async () => 'done');

    expect(queryClient.getQueryData(['detail'])).toBe('shown');
    unsubscribe();
  });

  it('keeps everything when the write fails', async () => {
    queryClient.setQueryData(['list'], []);

    await expect(
      write(async () => {
        throw new Error('refused');
      })
    ).rejects.toThrow('refused');

    expect(queryClient.getQueryData(['list'])).toEqual([]);
  });
});
