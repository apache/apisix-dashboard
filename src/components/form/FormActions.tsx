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
import { Button } from '@api7/ui-components';
import { type LinkProps, useNavigate } from '@tanstack/react-router';
import { type ReactNode, useContext } from 'react';
import { useTranslation } from 'react-i18next';

import { FormDrawerContext } from './form-cards';

/** The buttons at the end of a form, the one that submits last. */
export const FormActions = ({ children }: { children: ReactNode }) => {
  const inDrawer = useContext(FormDrawerContext);
  if (!inDrawer) {
    return <div className="mt-4 flex justify-end gap-2">{children}</div>;
  }
  return (
    <>
      <div className="h-4 shrink-0" />
      <div className="sticky bottom-0 z-10 -mx-6 mt-auto flex justify-end gap-2 border-t border-border bg-background px-6 py-3">
        {children}
      </div>
    </>
  );
};

export type FormCancelBtnProps = Pick<LinkProps, 'to' | 'params'>;

/**
 * Abandon a form and go back to its list page. It navigates through the
 * router, so a dirty form routes it through the same navigation guard as any
 * other navigation, with no separate confirmation code path. It is a button,
 * as it always was, because it acts on the form rather than being a link.
 */
export const FormCancelBtn = ({ to, params }: FormCancelBtnProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <Button
      type="button"
      variant="outline"
      onClick={() => void navigate({ to, params, search: true })}
    >
      {t('form.btn.cancel')}
    </Button>
  );
};

/** Discards what was changed on a tab, see `useEditCancelGuard`. */
export const FormCancelButton = ({ onClick }: { onClick: () => void }) => {
  const { t } = useTranslation();
  return (
    <Button type="button" variant="outline" onClick={onClick}>
      {t('form.btn.cancel')}
    </Button>
  );
};
