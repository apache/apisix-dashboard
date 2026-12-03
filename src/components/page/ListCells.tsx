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
import { Badge } from '@api7/ui-components';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { CopyableId } from '@/components/page/CopyableId';
import { LabelBadges } from '@/components/page/DetailHeader';

type IdentityCellProps = {
  id: string;
  name?: string;
  /** The link to the resource, around the given text. */
  link: (text: string) => ReactNode;
};

/**
 * The first cell of a row: the link to the resource. It carries the name with
 * the id below it, or the id when there is no name.
 */
export const IdentityCell = ({ id, name, link }: IdentityCellProps) => {
  if (!name) return <CopyableId value={id}>{link(id)}</CopyableId>;
  return (
    <div className="flex min-w-0 flex-col items-start gap-0.5">
      {link(name)}
      <div className="max-w-full text-xs text-muted-foreground">
        <CopyableId value={id} />
      </div>
    </div>
  );
};

/** The first values as chips, and a count that holds the others. */
export const ChipList = ({
  values,
  limit = 2,
}: {
  values: string[];
  limit?: number;
}) => {
  if (values.length === 0) return '-';
  const hidden = values.slice(limit);
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-1">
      {values.slice(0, limit).map((value) => (
        <code
          key={value}
          title={value}
          className="max-w-full truncate rounded bg-muted px-1.5 py-0.5 text-xs"
        >
          {value}
        </code>
      ))}
      {hidden.length > 0 && (
        <Badge title={hidden.join(', ')}>{`+${hidden.length}`}</Badge>
      )}
    </div>
  );
};

export const LabelsCell = ({ labels }: { labels?: Record<string, string> }) =>
  labels && Object.keys(labels).length > 0 ? (
    <LabelBadges labels={labels} limit={3} />
  ) : (
    '-'
  );

/** A resource without a status is enabled. */
export const StatusCell = ({ status }: { status?: number }) => {
  const { t } = useTranslation();
  const enabled = status !== 0;
  return (
    <Badge color={enabled ? 'green' : 'red'} dot>
      {enabled ? t('table.enabled') : t('table.disabled')}
    </Badge>
  );
};
