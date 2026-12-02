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
import { Tooltip, TooltipContent, TooltipTrigger } from '@api7/ui-components';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { formatDateTime, relativeTime } from '@/utils/format-time';

type RelativeTimeProps = {
  date: Date;
  /** What to show instead of how long ago, for a state such as "Expired". */
  children?: ReactNode;
  className?: string;
};

/**
 * A time in a table, a card or a header: how long ago, with a dotted line
 * under it and the exact time on hover. The line says that there is more to
 * see, and the element takes the focus so that the exact time is reached with
 * the keyboard too. A `time` element carries the exact time for whoever reads
 * the page by other means. The library gives an element with a `data-slot`
 * that is not inside another one its own size and colour, and the trigger of a
 * tooltip has one, so the time takes them from the element it is in.
 */
export const RelativeTime = ({
  date,
  children,
  className,
}: RelativeTimeProps) => {
  const { i18n } = useTranslation();
  const locale = i18n.language;
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <time
            dateTime={date.toISOString()}
            tabIndex={0}
            className={`cursor-default whitespace-nowrap underline decoration-dotted underline-offset-4 [font-size:inherit] [line-height:inherit] ${className ?? 'text-inherit'}`}
          />
        }
      >
        {children ?? relativeTime(date, locale)}
      </TooltipTrigger>
      <TooltipContent>{formatDateTime(date, locale)}</TooltipContent>
    </Tooltip>
  );
};
