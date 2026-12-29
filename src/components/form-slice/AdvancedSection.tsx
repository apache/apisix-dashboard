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
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@api7/ui-components';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useFormCards } from '@/components/form/form-cards';

/**
 * Fields that are rarely needed, behind a heading that opens them. Closing it
 * keeps their values. It starts open when one of them has a value.
 */
export const AdvancedSection = ({
  filled,
  children,
}: {
  filled: boolean;
  children: ReactNode;
}) => {
  const { t } = useTranslation();
  const cards = useFormCards();
  const [open, setOpen] = useState(filled);
  if (!cards) return children;
  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger>{t('form.advanced')}</CollapsibleTrigger>
      {/* The panel cuts off what is outside of it, so it is made wider than
          its fields by the room that their focus rings take. */}
      <CollapsibleContent className="-mx-1">
        <div className="flex flex-col gap-4 px-1 pt-4 pb-1">{children}</div>
      </CollapsibleContent>
    </Collapsible>
  );
};
