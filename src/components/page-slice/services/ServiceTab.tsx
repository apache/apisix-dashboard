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
import { Skeleton } from '@api7/ui-components';
import { Suspense } from 'react';

import { FormCardsContext } from '@/components/form/form-cards';
import type { ServiceSection } from '@/components/form-slice/FormPartService';
import { FORM_COLUMN_WIDTH } from '@/components/form-slice/FormSection/width';

import { ServiceEditForm } from './ServiceEditForm';

/** A tab of a service that shows and saves one section of it. */
export const ServiceTab = ({
  id,
  section,
}: {
  id: string;
  section: ServiceSection;
}) => (
  <div className={`mx-auto w-full ${FORM_COLUMN_WIDTH}`}>
    <FormCardsContext value={true}>
      <Suspense fallback={<Skeleton className="h-[400px]" />}>
        <ServiceEditForm key={id} id={id} section={section} />
      </Suspense>
    </FormCardsContext>
  </div>
);
