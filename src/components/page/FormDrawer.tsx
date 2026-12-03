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
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '@api7/ui-components';
import { useIsMutating } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import {
  FormCardsContext,
  FormDrawerContext,
} from '@/components/form/form-cards';

type FormDrawerProps = {
  title: string;
  description?: ReactNode;
  /** What stands under the title of a stored resource: its id and times. */
  meta?: ReactNode;
  /** What can be done with it, at the end of the same line. */
  actions?: ReactNode;
  /**
   * Leaves the address of the drawer. A form with unsaved work asks first,
   * through the guard of the navigation, and the drawer then stays.
   */
  onClose: () => void;
  children: ReactNode;
};

/**
 * The drawer in which a resource is added or edited, over its list. It is open
 * for as long as the address names it. It does not close while saving.
 */
export const FormDrawer = (props: FormDrawerProps) => {
  const { title, description, meta, actions, onClose, children } = props;
  const { t } = useTranslation();
  const saving = useIsMutating() > 0;
  return (
    <Drawer
      open
      disablePointerDismissal
      onOpenChange={(open) => {
        if (!open && !saving) onClose();
      }}
    >
      <DrawerContent size="lg" closeLabel={t('a11y.close')}>
        <DrawerHeader>
          <DrawerTitle>{title}</DrawerTitle>
          {description && <DrawerDescription>{description}</DrawerDescription>}
          {meta && (
            <div className="flex flex-wrap items-center gap-3 text-xs">
              {meta}
              {/* Into the room of the header that is beside the close button, so
                  that the actions end where the form does. */}
              <div className="-mr-6 ml-auto">{actions}</div>
            </div>
          )}
        </DrawerHeader>
        {/* A column down to the form, so that its buttons reach the bottom of
            the drawer however short it is. */}
        <DrawerBody className="flex flex-col px-6 py-0 [&_form]:flex [&_form]:flex-1 [&_form]:flex-col">
          <FormCardsContext value={true}>
            <FormDrawerContext value={true}>{children}</FormDrawerContext>
          </FormCardsContext>
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
};
