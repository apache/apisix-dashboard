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
import { Skeleton } from '@api7/ui-components';
import { useNavigate } from '@tanstack/react-router';
import { type ReactNode, Suspense } from 'react';
import { useTranslation } from 'react-i18next';

import type { FormCancelBtnProps } from '@/components/form/FormActions';
import type { DetailResource } from '@/components/page/DetailNotFound';
import { FormDrawer } from '@/components/page/FormDrawer';
import {
  type HeaderRecord,
  ResourceActions,
  ResourceMeta,
} from '@/components/page/ResourceHeader';

type Props = {
  resource: DetailResource;
  /** The list that the drawer is over. */
  list: FormCancelBtnProps;
  children: ReactNode;
};

/** The drawer that adds a resource. */
export const AddDrawer = ({ resource, list, children }: Props) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <FormDrawer
      title={t('info.add.title', { name: t(`${resource}.singular`) })}
      description={t(`sourceDescriptions.${resource}`)}
      onClose={() => void navigate({ ...list, search: true })}
    >
      {children}
    </FormDrawer>
  );
};

/** The drawer that edits a stored resource. Its form may suspend. */
export const EditDrawer = (
  props: Props & {
    id: string;
    record?: HeaderRecord;
    /** Says which resource it is, where the record has no `name`. */
    name?: string;
    deleteApi: string;
  }
) => {
  const { resource, list, id, record, deleteApi, children } = props;
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <FormDrawer
      title={t('info.edit.title', { name: t(`${resource}.singular`) })}
      description={props.name ?? (record?.name || id)}
      onClose={() => void navigate({ ...list, search: true })}
      meta={<ResourceMeta id={id} record={record} />}
      actions={
        record && (
          <ResourceActions
            resource={resource}
            id={id}
            deleteApi={deleteApi}
            onDeleted={() =>
              navigate({ ...list, search: true, ignoreBlocker: true })
            }
          />
        )
      }
    >
      <Suspense fallback={<Skeleton className="mt-4 h-[400px]" />}>
        {children}
      </Suspense>
    </FormDrawer>
  );
};
