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
import type { LinkProps } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { RouteLinkBtn } from '@/components/Btn';
import type { FileRoutesByTo } from '@/routeTree.gen';

export type BackTarget = {
  to: keyof FileRoutesByTo;
  params?: LinkProps['params'];
};

type BackLinkProps = BackTarget & {
  /** Names the page that the link goes to. */
  label: string;
};

/** The way back inside a header: an arrow on the left of the title. */
export const BackIconLink = ({ to, params, label }: BackLinkProps) => (
  <RouteLinkBtn
    to={to}
    params={params}
    variant="ghost"
    size="icon"
    aria-label={label}
  >
    <ArrowLeft aria-hidden="true" />
  </RouteLinkBtn>
);

/** The way back above the header card of a resource that has pages of its own. */
export const BackTextLink = ({ to, params, label }: BackLinkProps) => {
  const { t } = useTranslation();
  return (
    <RouteLinkBtn
      to={to}
      params={params}
      variant="ghost"
      size="sm"
      className="w-fit"
      aria-label={label}
    >
      <ArrowLeft aria-hidden="true" />
      {t('header.back')}
    </RouteLinkBtn>
  );
};
