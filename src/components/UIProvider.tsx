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
import { ConfigProvider, Toaster } from '@api7/ui-components';
import { useTranslation } from 'react-i18next';

import { ConfirmHost } from '@/components/confirm/ConfirmHost';

// The library ships en-US and zh-CN texts only. Other app languages fall
// back to en-US for the library's own labels.
const toLibraryLocale = (lng: string) => (lng === 'zh' ? 'zh-CN' : 'en-US');

export const UIProvider = ({ children }: { children: React.ReactNode }) => {
  const { i18n } = useTranslation();
  return (
    <ConfigProvider locale={toLibraryLocale(i18n.language)}>
      {children}
      <Toaster
        position="top-right"
        limit={5}
        // Base UI renders a toast as role="dialog" (role="alertdialog" for
        // errors), so e2e locates toasts through this id instead of a role.
        slotProps={{ root: { 'data-testid': 'toast' } }}
      />
      <ConfirmHost />
    </ConfigProvider>
  );
};
