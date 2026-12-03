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

import {
  APPSHELL_HEADER_HEIGHT,
  APPSHELL_NAVBAR_WIDTH,
} from '@/config/constant';

type AppShellProps = {
  header: ReactNode;
  navbar: ReactNode;
  /** Whether the navigation is open on a screen below the `md` width. */
  navbarOpened: boolean;
  children: ReactNode;
};

/**
 * The frame of every page: a fixed header, a fixed navigation on the left and
 * the page in the rest. Below the `md` width the navigation is hidden until
 * it is opened. The header height and the navigation width are CSS variables,
 * so that the offsets of the three areas cannot drift apart.
 */
export const AppShell = (props: AppShellProps) => {
  const { header, navbar, navbarOpened, children } = props;
  return (
    <div
      className="min-h-screen"
      style={
        {
          '--app-header-height': `${APPSHELL_HEADER_HEIGHT}px`,
          '--app-navbar-width': `${APPSHELL_NAVBAR_WIDTH}px`,
        } as React.CSSProperties
      }
    >
      <header className="fixed inset-x-0 top-0 z-30 h-(--app-header-height) border-b border-border bg-background">
        {header}
      </header>
      <aside
        id="app-navbar"
        className={`fixed bottom-0 left-0 top-(--app-header-height) z-20 w-(--app-navbar-width) overflow-y-auto border-r border-border bg-background ${
          navbarOpened ? '' : 'max-md:hidden'
        }`}
      >
        {navbar}
      </aside>
      <main className="min-h-screen bg-page pt-(--app-header-height) md:pl-(--app-navbar-width)">
        <div className="p-workspace">{children}</div>
      </main>
    </div>
  );
};
