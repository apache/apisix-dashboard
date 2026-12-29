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
import { createContext, useContext } from 'react';
import { useTranslation } from 'react-i18next';

/**
 * The forms that are laid out as cards: those of services, routes and
 * upstreams. Sections draw a titled card and fields mark themselves optional.
 */
export const FormCardsContext = createContext(false);

/** Whether the form is in a drawer, which keeps its buttons at the bottom. */
export const FormDrawerContext = createContext(false);

export const useFormCards = () => useContext(FormCardsContext);

/**
 * What marks a field that may stay empty, as props of a field. The marker is
 * hidden from the accessible name, so that a field is named by its label alone.
 */
export const useOptional = () => {
  const cards = useFormCards();
  const { t } = useTranslation();
  if (!cards) return {};
  return {
    optional: true,
    // The library types this as text and renders any node. A node is what can
    // be hidden from assistive technology.
    optionalLabel: (
      <span aria-hidden="true" className="font-normal">
        {t('form.optional')}
      </span>
    ) as unknown as string,
  };
};
