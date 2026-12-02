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
import { Avatar } from '@api7/ui-components';
import { Link, useChildMatches, useNavigate } from '@tanstack/react-router';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { type BackTarget, BackTextLink } from '@/components/page/BackLink';
import { ContentCard } from '@/components/page/ContentCard';
import { DetailEditContext } from '@/components/page/detail-edit';
import { DetailHeader, LabelBadges } from '@/components/page/DetailHeader';
import type { DetailResource } from '@/components/page/DetailNotFound';
import {
  type HeaderRecord,
  ResourceActions,
  ResourceMeta,
} from '@/components/page/ResourceHeader';

type ParentResourceFrameProps = {
  resource: DetailResource;
  id: string;
  record?: HeaderRecord;
  /** The resource does not exist, so nothing of it frames the page. */
  missing?: boolean;
  name?: string;
  /** The list that the resource is part of. */
  back: BackTarget;
  /** The first tab of the resource, which shows and edits it. */
  home: BackTarget;
  /** The id of the route of every tab, the first one first. */
  tabRouteIds: string[];
  tabs: ReactNode;
  deleteApi: string;
  onDeleted: () => void | Promise<void>;
  children: ReactNode;
};

/**
 * The frame of a resource that has pages of its own. On a tab: the way back,
 * a header card, and a card with the tabs and the page. On a step below a tab
 * (adding, or one item) the header shrinks to the name, and the page brings
 * its own way back.
 */
export const ParentResourceFrame = (props: ParentResourceFrameProps) => {
  const { resource, id, record, back, home, tabRouteIds, children } = props;
  const { t } = useTranslation();
  const navigate = useNavigate();
  const routeId = useChildMatches({
    select: (matches) => matches[0]?.routeId as string | undefined,
  });
  const onTab = !routeId || tabRouteIds.includes(routeId);
  const onHome = routeId === tabRouteIds[0];

  // leaving the first tab ends the editing
  const [edit, setEdit] = useState({ editing: false, onHome });
  if (edit.onHome !== onHome) {
    setEdit({ editing: edit.onHome ? false : edit.editing, onHome });
  }
  const setReadOnly = (readOnly: boolean) =>
    setEdit((v) => ({ ...v, editing: !readOnly }));
  const startEditing = () => {
    setReadOnly(false);
    if (!onHome) void navigate(home);
  };

  const name = props.name ?? (record?.name || id);
  if (props.missing) {
    // the first tab still renders, up to where its load fails
    return (
      <DetailEditContext.Provider value={[true, setReadOnly]}>
        <ContentCard>{children}</ContentCard>
      </DetailEditContext.Provider>
    );
  }
  return (
    <DetailEditContext.Provider value={[!edit.editing, setReadOnly]}>
      <div className="flex flex-col gap-workspace">
        {onTab && (
          <BackTextLink
            {...back}
            label={t('header.backTo', { name: t(`sources.${resource}`) })}
          />
        )}
        {onTab ? (
          <DetailHeader
            leading={<Avatar name={name} size="lg" />}
            title={name}
            description={record?.desc}
            labels={record?.labels && <LabelBadges labels={record.labels} />}
            meta={<ResourceMeta id={id} record={record} />}
            actions={
              record && (
                <ResourceActions
                  resource={resource}
                  id={id}
                  onEdit={edit.editing ? undefined : startEditing}
                  deleteApi={props.deleteApi}
                  onDeleted={props.onDeleted}
                />
              )
            }
          />
        ) : (
          <div
            data-slot="detail-header"
            className="flex items-center gap-2 rounded-container bg-card px-4 py-2 shadow-card"
          >
            <Avatar name={name} size="sm" />
            <h1 className="m-0 min-w-0 truncate text-sm font-medium">
              <Link {...home} title={name} className="hover:underline">
                {name}
              </Link>
            </h1>
          </div>
        )}
        <ContentCard>
          {onTab && <div className="-mt-2 mb-4">{props.tabs}</div>}
          {children}
        </ContentCard>
      </div>
    </DetailEditContext.Provider>
  );
};
