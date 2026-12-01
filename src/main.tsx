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
import '@mantine/core/styles.css';
import '@fontsource-variable/inter';
import './styles/tailwind.css';
import './styles/global.css';

import { createTheme, MantineProvider } from '@mantine/core';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import ReactDOM from 'react-dom/client';

import { UIProvider } from './components/UIProvider';
import { queryClient, router } from './config/global';

// Keep Mantine modals and drawers below the library dialogs (z-index 50), so
// a confirm dialog opened from a Mantine drawer stays on top. Remove this once
// no Mantine overlay is left.
const theme = createTheme({
  components: {
    Modal: { defaultProps: { zIndex: 40 } },
    Drawer: { defaultProps: { zIndex: 40 } },
  },
});

// Render the app
const rootElement = document.getElementById('root')!;
if (!rootElement.innerHTML) {
  const root = ReactDOM.createRoot(rootElement);
  root.render(
    <StrictMode>
      <MantineProvider theme={theme}>
        <UIProvider>
          <QueryClientProvider client={queryClient}>
            <RouterProvider router={router} />
          </QueryClientProvider>
        </UIProvider>
      </MantineProvider>
    </StrictMode>
  );
}
