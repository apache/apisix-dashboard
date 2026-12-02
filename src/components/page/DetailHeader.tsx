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

const SHOWN_LABELS = 5;

type DetailHeaderProps = {
  /**
   * `card` is the card above the pages of a resource. `inline` is the header
   * of a page that is already inside a card.
   */
  variant?: 'card' | 'inline';
  /** What is on the left of the title: an avatar or the way back. */
  leading?: ReactNode;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  description?: string;
  labels?: ReactNode;
  meta?: ReactNode;
};

/**
 * Who a page is about, and what can be done with it. Titles and descriptions
 * are typed by users, so each is cut to one line with the whole text in its
 * title.
 */
export const DetailHeader = (props: DetailHeaderProps) => {
  const {
    variant = 'card',
    leading,
    title,
    subtitle,
    actions,
    description,
    labels,
    meta,
  } = props;
  return (
    <div
      data-slot="detail-header"
      className={
        variant === 'card'
          ? 'flex flex-wrap items-start gap-4 rounded-container bg-card p-4 shadow-card'
          : 'flex items-start gap-2'
      }
    >
      {leading}
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-baseline gap-2">
            <h1
              title={title}
              className="m-0 min-w-0 truncate text-lg leading-8 font-semibold"
            >
              {title}
            </h1>
            {subtitle && (
              <span
                title={subtitle}
                className="min-w-0 truncate text-sm text-muted-foreground"
              >
                ({subtitle})
              </span>
            )}
          </div>
          {actions}
        </div>
        {description && (
          <p
            title={description}
            className="m-0 truncate text-sm text-muted-foreground"
          >
            {description}
          </p>
        )}
        {(labels || meta) && (
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs">
            {labels}
            {meta && (
              <div className="ml-auto flex flex-wrap items-center gap-3">
                {meta}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

/** The first labels as badges, then how many more there are. */
export const LabelBadges = ({
  labels,
  limit = SHOWN_LABELS,
}: {
  labels: Record<string, string>;
  limit?: number;
}) => {
  const entries = Object.entries(labels).map(([k, v]) => `${k}: ${v}`);
  if (!entries.length) return null;
  const hidden = entries.slice(limit);
  return (
    <div className="flex min-w-0 flex-wrap gap-1.5">
      {entries.slice(0, limit).map((text) => (
        <Badge
          key={text}
          color="blue"
          title={text}
          className="max-w-60 truncate"
        >
          {text}
        </Badge>
      ))}
      {hidden.length > 0 && (
        <Badge
          color="blue"
          title={hidden.join(', ')}
        >{`+${hidden.length}`}</Badge>
      )}
    </div>
  );
};
