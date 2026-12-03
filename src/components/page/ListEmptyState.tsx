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
import { type ReactNode, useId } from 'react';
import { useTranslation } from 'react-i18next';

import type { Resources } from '@/config/i18n';

type ListEmptyProps = {
  /** What is said, "No Data" when nothing is given. */
  description?: string;
  /** A hint under it, in a smaller size. */
  helperText?: ReactNode;
};

// The picture behind the words, as the legacy console draws it. It is inline and painted with the theme variables of the
// library, so it follows the theme without a file for each. It fills the box and is cropped like `bg-cover`.
function ListEmptyArt() {
  const id = useId();
  const top = `${id}-top`;
  const bottom = `${id}-bottom`;
  const fade = (
    <>
      <stop style={{ stopColor: 'var(--color-muted)' }} />
      <stop offset="1" style={{ stopColor: 'var(--color-background)' }} />
    </>
  );
  const line = { stroke: 'color-mix(in srgb, var(--color-border) 50%, transparent)', strokeWidth: 1.66297 };
  return (
    <svg aria-hidden="true" viewBox="0 0 1144 240" preserveAspectRatio="xMidYMid slice" fill="none" className="pointer-events-none absolute inset-0 size-full">
      <line x1="-41.0263" y1="184.671" x2="1313.92" y2="-15.4452" style={line} />
      <circle cx="-4" cy="216" r="487" style={line} />
      <path d="M247.999 -34.2715L-61.6328 408.033L57.8151 -37.7525L247.999 -34.2715Z" fill={`url(#${top})`} />
      <path d="M-61.6309 408.035L-108.628 -129.828L57.8171 -37.7506L-61.6309 408.035Z" style={{ fill: 'var(--color-muted)' }} />
      <path d="M888 136.018L1748 -303L1356.74 264L888 136.018Z" fill={`url(#${bottom})`} />
      <path d="M1296.53 534L888 136L1357 263.763L1296.53 534Z" style={{ fill: 'var(--color-muted)' }} />
      <defs>
        <linearGradient id={top} x1="27.5244" y1="431.923" x2="158.842" y2="-58.1611" gradientUnits="userSpaceOnUse">
          {fade}
        </linearGradient>
        <linearGradient id={bottom} x1="1609.5" y1="-369" x2="870.5" y2="221" gradientUnits="userSpaceOnUse">
          {fade}
        </linearGradient>
      </defs>
    </svg>
  );
}

// The empty state of a list or a grid of cards, as the legacy console draws it (`ListEmpty`): a 240px high box with the
// grey background picture, and the words in the middle. The body of an empty table holds this, a list of cards that is empty is
// replaced by it. See `DataEmpty` for what to say.
export function ListEmpty({ description: given, helperText }: ListEmptyProps) {
  const { t } = useTranslation();
  const description = given ?? t('noData');
  return (
    <div className="h-full w-full">
      <div data-slot="list-empty" className="relative flex h-60 w-full items-center justify-center overflow-hidden">
        <ListEmptyArt />
        <div className="relative flex flex-col items-center gap-2">
          <p className="text-center text-xl leading-6 font-medium text-muted-foreground">{description}</p>
          {helperText && (
            <p data-slot="list-empty-helper" className="text-center text-xs text-muted-foreground">
              {helperText}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export type ListEmptyStateProps = {
  /**
   * Resource key, used to look up the already-translated plural name in
   * `sources.*`. Typing it this way means a typo cannot compile.
   */
  resource: keyof Resources['en']['common']['sources'];
  /** A condition is on, so nothing matching is not the same as nothing there. */
  filtered?: boolean;
};

/**
 * Shown in the body of an empty table. Deliberately without a button: the Add
 * control of the toolbar sits right above it.
 */
export const ListEmptyState = ({ resource, filtered }: ListEmptyStateProps) => {
  const { t } = useTranslation();
  if (filtered) {
    return (
      <ListEmpty
        description={t('list.noMatch')}
        helperText={t('list.noMatchHint')}
      />
    );
  }
  return (
    <ListEmpty
      description={t('empty.description', { name: t(`sources.${resource}`) })}
      helperText={t('list.addHint')}
    />
  );
};
