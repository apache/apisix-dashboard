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
import { type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { BackIconLink, type BackTarget } from '@/components/page/BackLink';
import { DetailHeader, LabelBadges } from '@/components/page/DetailHeader';
import type { DetailResource } from '@/components/page/DetailNotFound';
import {
  type HeaderRecord,
  ResourceActions,
  ResourceMeta,
} from '@/components/page/ResourceHeader';

/** The header of a page that is a step below a list, such as an add page. */
export const StepHeader = ({
  resource,
  back,
  title,
}: {
  resource: DetailResource;
  back: BackTarget;
  title: string;
}) => {
  const { t } = useTranslation();
  return (
    <div className="mb-3">
      <DetailHeader
        variant="inline"
        leading={
          <BackIconLink
            {...back}
            label={t('header.backTo', { name: t(`sources.${resource}`) })}
          />
        }
        title={title}
        description={t(`sourceDescriptions.${resource}`)}
      />
    </div>
  );
};

type ResourcePageProps = {
  resource: DetailResource;
  id: string;
  back: BackTarget;
  record?: HeaderRecord;
  /** The title, where the record has no `name` that serves. */
  name?: string;
  readOnly: boolean;
  onEdit: () => void;
  deleteApi: string;
  onDeleted: () => void | Promise<void>;
  /** Actions that stay beside the menu in both modes. */
  extra?: ReactNode;
  children: ReactNode;
};

/** The page of a resource that has no pages below it. */
export const ResourcePage = (props: ResourcePageProps) => {
  const { resource, id, back, record, readOnly, extra, children } = props;
  const { t } = useTranslation();
  const name = props.name ?? (record?.name || id);
  return (
    <>
      <DetailHeader
        variant="inline"
        leading={
          <BackIconLink
            {...back}
            label={t('header.backTo', { name: t(`sources.${resource}`) })}
          />
        }
        title={
          readOnly
            ? name
            : t('info.edit.title', { name: t(`${resource}.singular`) })
        }
        subtitle={readOnly ? undefined : name}
        description={record?.desc}
        labels={record?.labels && <LabelBadges labels={record.labels} />}
        meta={<ResourceMeta id={id} record={record} />}
        actions={
          <div className="flex items-center gap-2">
            {extra}
            {readOnly && (
              <ResourceActions
                resource={resource}
                id={id}
                onEdit={props.onEdit}
                deleteApi={props.deleteApi}
                onDeleted={props.onDeleted}
              />
            )}
          </div>
        }
      />
      <div className="mt-2">{children}</div>
    </>
  );
};
