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
  Menu,
  MenuContent,
  MenuTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@api7/ui-components';
import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { CopyableId } from '@/components/page/CopyableId';
import { DeleteResourceMenuItem } from '@/components/page/DeleteResourceBtn';
import type { DetailResource } from '@/components/page/DetailNotFound';
import { RelativeTime } from '@/components/page/RelativeTime';
import { RowAction } from '@/components/page/RowActions';
import { refetchLists } from '@/config/query-client';
import { fromEpochSeconds } from '@/utils/format-time';

/** What a header can say about a stored resource. */
export type HeaderRecord = {
  name?: string;
  desc?: string;
  labels?: Record<string, string>;
  create_time?: unknown;
  update_time?: unknown;
};

const LabeledTime = ({ label, value }: { label: string; value: unknown }) => {
  const date = fromEpochSeconds(value);
  if (!date) return null;
  return (
    <span className="whitespace-nowrap text-muted-foreground">
      {label} <RelativeTime date={date} />
    </span>
  );
};

export const ResourceMeta = ({
  id,
  record,
}: {
  id: string;
  record?: HeaderRecord;
}) => {
  const { t } = useTranslation();
  return (
    <>
      <Popover>
        <PopoverTrigger render={<Button variant="link" size="sm" />}>
          {t('header.viewId')}
        </PopoverTrigger>
        <PopoverContent align="end" className="max-w-md p-3 text-sm">
          <code className="break-all">
            <CopyableId value={id}>{id}</CopyableId>
          </code>
        </PopoverContent>
      </Popover>
      <LabeledTime label={t('header.created')} value={record?.create_time} />
      <LabeledTime label={t('header.updated')} value={record?.update_time} />
    </>
  );
};

type ResourceActionsProps = {
  resource: DetailResource;
  id: string;
  /** Left out while the resource is being edited. */
  onEdit?: () => void;
  deleteApi: string;
  onDeleted: () => void | Promise<void>;
  children?: ReactNode;
};

/** The menu of actions on the resource of a page, the destructive one last. */
export const ResourceActions = (props: ResourceActionsProps) => {
  const { resource, id, onEdit, deleteApi, onDeleted, children } = props;
  const { t } = useTranslation();
  return (
    <Menu>
      <MenuTrigger render={<Button variant="outline" />}>
        {t('table.actions')}
        <ChevronDown aria-hidden="true" />
      </MenuTrigger>
      <MenuContent align="end">
        {children}
        {onEdit && <RowAction onClick={onEdit}>{t('form.btn.edit')}</RowAction>}
        <DeleteResourceMenuItem
          name={t(`${resource}.singular`)}
          target={id}
          api={deleteApi}
          onSuccess={async () => {
            await onDeleted();
            // the list that is left for can be on screen already
            void refetchLists();
          }}
        />
      </MenuContent>
    </Menu>
  );
};
