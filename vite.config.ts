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
/// <reference types="vitest/config" />
import { readdirSync } from 'node:fs';

import tailwindcss from '@tailwindcss/vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import babel from '@rolldown/plugin-babel';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import UnpluginIcons from 'unplugin-icons/vite';
import UnpluginInfo from 'unplugin-info/vite';
import { defineConfig } from 'vite';

import { API_PREFIX, BASE_PATH } from './src/config/constant.ts';
import i18nProgress from './vite-plugin-i18n-progress.ts';

const inDevContainer = process.env.REMOTE_CONTAINERS === 'true';

if (inDevContainer) {
  // eslint-disable-next-line no-console
  console.info('Running in dev container');
}

// https://vite.dev/config/
export default defineConfig({
  base: BASE_PATH,
  resolve: { tsconfigPaths: true },
  test: {
    // unit tests live under src/ and scripts/; the Playwright specs in e2e/
    // must not be collected even when vitest is invoked without a filter
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.mjs'],
    // Tests run without a DOM and stub `localStorage` where they need it. The
    // global of Node.js only prints a warning when something touches it.
    execArgv: ['--no-experimental-webstorage'],
  },
  server: {
    // as an example, if you want to use the e2e server as the api server,
    proxy: {
      [API_PREFIX]: {
        target: 'http://localhost:9180',
        changeOrigin: true,
      },
    },
    ...(inDevContainer && {
      host: '0.0.0.0',
      port: 5173,
      strictPort: true,
      hmr: {
        protocol: 'ws',
        host: '127.0.0.1',
        port: 5174,
      },
      proxy: {
        [API_PREFIX]: {
          target: 'http://apisix:9180',
          changeOrigin: true,
        },
      },
    }),
  },
  build: {
    rolldownOptions: {
      output: {
        // Match files, not package names as entries: the name of a package
        // as an entry pulls in its whole main module, and for `monaco-editor`
        // that is every language and the CSS, HTML and TypeScript workers.
        codeSplitting: {
          groups: [
            {
              name: 'react-vendor',
              test: /node_modules\/(react|react-dom)\//,
            },
            {
              name: 'monaco-editor-vendor',
              test: /node_modules\/(monaco-editor|@monaco-editor)\//,
            },
          ],
        },
      },
    },
  },
  plugins: [
    tailwindcss(),
    UnpluginIcons({
      autoInstall: true,
      compiler: 'jsx',
      jsx: 'react',
    }),
    UnpluginInfo(),
    tanstackRouter({
      target: 'react',
      autoCodeSplitting: true,
      semicolons: false,
    }),
    i18nProgress({
      langs: readdirSync('./src/locales', { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name),
      baseLang: 'en',
      getTranslationDir: (lang) => `./src/locales/${lang}`,
    }),
    react(),
    // React Compiler. `babel-plugin-react-compiler` 1.0 rejects the syntax tree of
    // Babel 8, so `@babel/core` stays on 7.
    babel({ presets: [reactCompilerPreset()] }),
  ],
});
