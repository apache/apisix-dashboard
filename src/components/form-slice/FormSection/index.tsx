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
import type { ComponentProps, ReactNode } from 'react';

import { useFormCards } from '@/components/form/form-cards';
import { FORM_ROWS } from '@/components/form/rows';

// Every row of the body of a card, which has no legend among them.
const FORM_ROWS_ALL = '[&>*+*]:mt-4';

export type FormSectionProps = Omit<ComponentProps<'fieldset'>, 'form'> & {
  legend?: ReactNode;
  extra?: ReactNode;
  /** A line under the title, shown by the card layout. */
  description?: ReactNode;
};

const LegendGroup = ({
  legend,
  extra,
  description,
  cards,
}: Pick<FormSectionProps, 'legend' | 'extra' | 'description'> & {
  cards: boolean;
}) => {
  if (!legend && !extra) {
    return null;
  }
  return (
    <legend
      className={
        cards
          ? 'float-left w-full bg-muted px-4 py-3 text-sm font-semibold'
          : 'px-2 text-sm font-medium'
      }
    >
      <span className="flex items-center gap-2">
        {legend}
        {extra}
      </span>
      {cards && description && (
        <span className="mt-1 block text-xs font-normal text-muted-foreground">
          {description}
        </span>
      )}
    </legend>
  );
};

export const FormSection = (props: FormSectionProps) => {
  const { className, legend, extra, description, children, ...restProps } =
    props;
  const cards = useFormCards();
  return (
    <fieldset
      className={[
        cards ? 'p-0 overflow-hidden' : `${FORM_ROWS} p-4`,
        'my-4 min-w-0 scroll-mt-[calc(var(--app-header-height,60px)+20px)] rounded-md border border-border',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...restProps}
    >
      <LegendGroup
        legend={legend}
        extra={extra}
        description={description}
        cards={cards}
      />
      {cards
        ? // A section that is switched off is its title alone.
          children && (
            <div className={`clear-both p-4 ${FORM_ROWS_ALL}`}>{children}</div>
          )
        : children}
    </fieldset>
  );
};
