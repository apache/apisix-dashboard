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
import { Sidebar, SidebarItem } from '@api7/ui-components';
import { Link, useMatchRoute } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { UICommitSha } from '@/components/UICommitSha';
import { navRoutes } from '@/config/navRoutes';

export const Navbar = () => {
  const { t } = useTranslation();
  const matchRoute = useMatchRoute();
  return (
    <div className="flex min-h-full flex-col">
      <Sidebar className="w-full flex-1">
        {navRoutes.map(({ icon: Icon, to, label }) => (
          <SidebarItem
            key={to}
            render={<Link to={to} />}
            active={!!matchRoute({ to, fuzzy: true })}
            // decorative: the link's accessible name must stay the label alone
            icon={<Icon aria-hidden focusable="false" />}
          >
            {t(`sources.${label}`)}
          </SidebarItem>
        ))}
      </Sidebar>
      <div className="flex px-2 pb-2">
        <UICommitSha />
      </div>
    </div>
  );
};
