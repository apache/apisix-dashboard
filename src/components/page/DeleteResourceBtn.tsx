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
import { Button, type ButtonProps, toast } from '@api7/ui-components';
import { type AxiosResponse, isAxiosError } from 'axios';
import { useCallback } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { confirm } from '@/components/confirm/store';
import { RowAction } from '@/components/page/RowActions';
import { queryClient } from '@/config/global';
import { req } from '@/config/req';

type DeleteResourceOptions = {
  name: string;
  api: string;
  target?: string;
  onSuccess?:
    | ((res: AxiosResponse<unknown, unknown>) => void)
    | ((res: AxiosResponse<unknown, unknown>) => Promise<void>)
    | (() => void)
    | (() => Promise<void>);
};
type DeleteResourceProps = DeleteResourceOptions & {
  mode?: 'detail' | 'list';
} & ButtonProps;

/**
 * Forgets the cached data that nothing on screen reads. A route loader takes
 * what is cached, however old, and `useSuspenseQuery` does not fetch again for
 * a second, so after a delete a cached list would still show the resource.
 * A query that is being fetched is left alone: removing it cancels the fetch,
 * and the one who waits for it gets the cancellation as an error.
 */
const dropCachedQueries = () =>
  queryClient.removeQueries({ type: 'inactive', fetchStatus: 'idle' });

/** Asks for the confirmation and deletes the resource when it is given. */
const useDeleteResource = (options: DeleteResourceOptions) => {
  const { name, target, api, onSuccess } = options;
  const { t } = useTranslation();
  return useCallback(async () => {
    const ok = await confirm({
      title: t('info.delete.title', { name: name }),
      // One locale-owned sentence with the identifier in a bold slot. The old
      // three-piece concatenation (sentence + target + a literal '?'/'¿?')
      // garbled es/de/tr where the sentence already ends the question (#3417).
      description: (
        <Trans
          i18nKey="info.delete.confirm"
          values={{ name: target || name }}
          components={[<strong key="target" className="mx-1 break-all" />]}
        />
      ),
      confirmLabel: t('form.btn.delete'),
      cancelLabel: t('form.btn.cancel'),
      destructive: true,
    });
    if (!ok) return;
    try {
      const res = await req.delete(api);
      dropCachedQueries();
      await onSuccess?.(res);
      toast.success(t('info.delete.success', { name: name }));
    } catch (e) {
      // the axios interceptor owns the error toast for HTTP/network
      // failures; swallow only those so a failed delete does not
      // surface as an unhandled rejection, while real bugs thrown
      // by onSuccess still propagate
      if (!isAxiosError(e)) throw e;
    }
  }, [t, name, target, api, onSuccess]);
};

export const DeleteResourceBtn = (props: DeleteResourceProps) => {
  const { name, target, api, onSuccess, mode = 'list', ...btnProps } = props;
  const { t } = useTranslation();
  const openModal = useDeleteResource({ name, target, api, onSuccess });
  return (
    <Button
      type="button"
      onClick={openModal}
      size="sm"
      variant={mode === 'detail' ? 'destructive' : 'ghost'}
      className={mode === 'detail' ? undefined : 'text-destructive'}
      {...btnProps}
    >
      {t('form.btn.delete')}
    </Button>
  );
};

/** The Delete item of the menu of a row. */
export const DeleteResourceMenuItem = (props: DeleteResourceOptions) => {
  const { t } = useTranslation();
  const openModal = useDeleteResource(props);
  return (
    <RowAction destructive onClick={openModal}>
      {t('form.btn.delete')}
    </RowAction>
  );
};
