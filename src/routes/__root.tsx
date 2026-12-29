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
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import {
  createRootRoute,
  type ErrorComponentProps,
  HeadContent,
  Outlet,
} from '@tanstack/react-router';
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools';
import { useState } from 'react';
import { I18nextProvider } from 'react-i18next';

import { AppShell } from '@/components/AppShell';
import { Header } from '@/components/Header';
import { Navbar } from '@/components/Navbar';
import { PageError } from '@/components/page/PageError';
import { SettingsModal } from '@/components/page/SettingsModal';
import i18n from '@/config/i18n';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const RootShell = () => {
  const [opened, setOpened] = useState(false);
  useDocumentTitle();
  return (
    <>
      <HeadContent />
      <AppShell
        header={<Header opened={opened} toggle={() => setOpened((v) => !v)} />}
        navbar={<Navbar />}
        navbarOpened={opened}
      >
        <Outlet />
      </AppShell>
      {import.meta.env.MODE !== 'test' && (
        <>
          <TanStackRouterDevtools />
          <ReactQueryDevtools initialIsOpen={false} />
        </>
      )}
      <SettingsModal />
    </>
  );
};

const Root = () => {
  return (
    <I18nextProvider i18n={i18n}>
      <RootShell />
    </I18nextProvider>
  );
};

/**
 * Loader/render failures land here when no child route handles them.
 * The settings modal must stay mounted: on a fresh install every request
 * 401s until the admin key is entered, and the modal is the only way in.
 */
const RootError = (props: ErrorComponentProps) => (
  <I18nextProvider i18n={i18n}>
    <PageError {...props} />
    <SettingsModal />
  </I18nextProvider>
);

export const Route = createRootRoute({
  component: Root,
  errorComponent: RootError,
});
