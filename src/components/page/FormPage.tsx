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
import type { ReactNode } from 'react';

import { FormCardsContext } from '@/components/form/form-cards';
import { FORM_COLUMN_WIDTH } from '@/components/form-slice/FormSection/width';
import type { BackTarget } from '@/components/page/BackLink';
import { ContentCard } from '@/components/page/ContentCard';
import type { DetailResource } from '@/components/page/DetailNotFound';
import { StepHeader } from '@/components/page/ResourcePage';

/** A page of its own for adding or editing a resource, as wide as the others. */
export const FormPage = (props: {
  resource: DetailResource;
  title: string;
  back: BackTarget;
  /** The id and times of a stored resource. */
  meta?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) => (
  <ContentCard>
    <div className={`mx-auto w-full ${FORM_COLUMN_WIDTH}`}>
      <StepHeader
        resource={props.resource}
        back={props.back}
        title={props.title}
      />
      {(props.meta || props.actions) && (
        <div className="flex flex-wrap items-center gap-3 text-xs">
          {props.meta}
          <div className="ml-auto">{props.actions}</div>
        </div>
      )}
      <FormCardsContext value={true}>{props.children}</FormCardsContext>
    </div>
  </ContentCard>
);
