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
import { isAxiosError } from 'axios';
import { useTranslation } from 'react-i18next';

import { confirm } from '@/components/confirm/store';
import { RowAction } from '@/components/page/RowActions';
import { dropCachedQueries } from '@/config/query-client';
import { req } from '@/config/req';

type StatusRowActionProps = {
  /** The kind of the resource, and which one it is. */
  name: string;
  target: string;
  api: string;
  status?: number;
  onSuccess: () => unknown;
};

/**
 * The item of a row menu that switches a resource off, or on again. It saves
 * at once, and sends the status alone.
 */
export const StatusRowAction = (props: StatusRowActionProps) => {
  const { name, target, api, status, onSuccess } = props;
  const { t } = useTranslation();
  const disable = status !== 0;
  const action = disable ? 'disable' : 'enable';
  const label = t(`list.status.${action}`);

  const toggle = async () => {
    const ok = await confirm({
      title: t(`list.status.${action}Title`, { name }),
      description: t(`list.status.${action}Text`, {
        target,
        interpolation: { escapeValue: false },
      }),
      confirmLabel: label,
      cancelLabel: t('form.btn.cancel'),
      destructive: disable,
    });
    if (!ok) return;
    try {
      await req.patch(api, { status: disable ? 0 : 1 });
      dropCachedQueries();
      await onSuccess();
      toast.success(t('info.edit.success', { name }));
    } catch (e) {
      // the axios interceptor has told what failed
      if (!isAxiosError(e)) throw e;
    }
  };

  return <RowAction onClick={() => void toggle()}>{label}</RowAction>;
};
