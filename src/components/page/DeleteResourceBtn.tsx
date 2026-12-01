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
import { Button, type ButtonProps } from '@mantine/core';
import { useCallbackRef } from '@mantine/hooks';
import { type AxiosResponse, isAxiosError } from 'axios';
import { Trans, useTranslation } from 'react-i18next';

import { confirm } from '@/components/confirm/store';
import { queryClient } from '@/config/global';
import { req } from '@/config/req';

type DeleteResourceProps = {
  name: string;
  api: string;
  target?: string;
  onSuccess?:
    | ((res: AxiosResponse<unknown, unknown>) => void)
    | ((res: AxiosResponse<unknown, unknown>) => Promise<void>)
    | (() => void)
    | (() => Promise<void>);
  DeleteBtn?: typeof Button;
  mode?: 'detail' | 'list';
} & ButtonProps;
export const DeleteResourceBtn = (props: DeleteResourceProps) => {
  const {
    name,
    target,
    api,
    onSuccess,
    DeleteBtn,
    mode = 'list',
    ...btnProps
  } = props;
  const { t } = useTranslation();
  const openModal = useCallbackRef(async () => {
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
      await onSuccess?.(res);
      toast.success(t('info.delete.success', { name: name }));
      // force invalidate all queries
      // because in playwright, if without this, the navigated page will not refresh
      // and the deleted source will not be removed from the list
      // And in normal use, I haven't reproduced this problem.
      // So this is a workaround for now
      // TODO: remove this
      queryClient.invalidateQueries();
    } catch (e) {
      // the axios interceptor owns the error toast for HTTP/network
      // failures; swallow only those so a failed delete does not
      // surface as an unhandled rejection, while real bugs thrown
      // by onSuccess/invalidate still propagate
      if (!isAxiosError(e)) throw e;
    }
  });
  if (DeleteBtn) {
    return <DeleteBtn onClick={openModal} />;
  }
  return (
    <Button
      onClick={openModal}
      size="compact-xs"
      variant="light"
      {...(mode === 'detail' && {
        size: 'compact-sm',
        variant: 'filled',
      })}
      color="red"
      {...btnProps}
    >
      {t('form.btn.delete')}
    </Button>
  );
};
