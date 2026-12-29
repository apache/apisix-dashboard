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
/* eslint-disable react-refresh/only-export-components -- the column helpers
   belong beside the menu they are used with */
import {
  Button,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
} from '@api7/ui-components';
import type { TFunction } from 'i18next';
import { MoreHorizontal } from 'lucide-react';
import { type ComponentProps,useId } from 'react';
import { useTranslation } from 'react-i18next';

// What every table gives its column of actions: the header, no sorting, and one width.
export const actionsColumn = (t: TFunction) =>
  ({
    header: t('table.actions'),
    enableSorting: false,
    meta: { className: 'w-20' },
  }) as const;

// A column of actions that are buttons in the row (approve and reject, resend and cancel), which need the width they take.
export const actionButtonsColumn = (t: TFunction) =>
  ({
    header: t('table.actions'),
    enableSorting: false,
  }) as const;

interface RowActionsProps {
  // The row the actions are on, named in the label of the button for whoever cannot see the row beside it.
  label: string;
  className?: string;
  children: React.ReactNode;
}

// The menu of the actions on a row of a table or a card: an icon button with three dots, and a menu that opens under its end.
// Put the actions that change nothing first (view, edit), then the others, and the one that destroys last as a `destructive`
// `RowAction`. An action that is not for the user is left out, one that cannot be done now is disabled with the reason.
export function RowActions({ label, className, children }: RowActionsProps) {
  const { t } = useTranslation();
  return (
    <Menu>
      <MenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('table.actionsFor', { label })}
            className={className}
          />
        }
      >
        <MoreHorizontal aria-hidden="true" />
      </MenuTrigger>
      <MenuContent align="end">{children}</MenuContent>
    </Menu>
  );
}

type RowActionProps = Omit<ComponentProps<typeof MenuItem>, 'variant'> & {
  // The action destroys something, which is shown in red.
  destructive?: boolean;
  // Why the action cannot be done now. It is written under the item that is disabled, for everyone to read, and the item is
  // described by it for a screen reader, so it does not wait for a pointer to be over the item.
  reason?: string;
};

export function RowAction({
  destructive,
  reason,
  disabled,
  ...props
}: RowActionProps) {
  const reasonId = useId();
  const explained = Boolean(disabled && reason);
  const item = (
    <MenuItem
      variant={destructive ? 'destructive' : undefined}
      disabled={disabled}
      aria-describedby={explained ? reasonId : undefined}
      {...props}
    />
  );
  if (!explained) return item;
  return (
    <>
      {item}
      <p
        id={reasonId}
        className="max-w-56 px-2 pb-1 text-xs text-muted-foreground"
      >
        {reason}
      </p>
    </>
  );
}
