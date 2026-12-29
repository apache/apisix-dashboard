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
import { buttonVariants } from '@api7/ui-components';
import { Menu, X } from 'lucide-react';
import type { FC } from 'react';
import { useTranslation } from 'react-i18next';

import apisixLogo from '@/assets/apisix-logo.svg';
import IconDocs from '~icons/tabler/book';

import { LanguageMenu } from './LanguageMenu';
import { SettingModalBtn } from './SettingModalBtn';

const DOCS_URL = 'https://apisix.apache.org/docs/';

const docsAnchorProps = {
  href: DOCS_URL,
  target: '_blank',
  rel: 'noopener noreferrer',
} as const;

/**
 * Labelled from `md` up, icon-only below it. The header also carries the
 * language control, whose label is the whole point of showing it, so Docs,
 * the secondary affordance, is what sheds its label when space runs out.
 * Long locales ("Documentación", "Dokumentation") overflow otherwise.
 */
const DocsBtn = () => {
  const { t } = useTranslation();
  return (
    <a
      {...docsAnchorProps}
      aria-label={t('docs')}
      className={buttonVariants({
        variant: 'secondary',
        className: 'max-md:size-8 max-md:px-0',
      })}
    >
      <IconDocs aria-hidden focusable="false" className="size-4.5" />
      <span className="max-md:hidden">{t('docs')}</span>
    </a>
  );
};

const Logo = () => {
  const { t } = useTranslation();
  return (
    <img
      src={apisixLogo}
      alt={t('apisix.logo')}
      width={24}
      height={24}
      className="size-6"
    />
  );
};

type HeaderProps = {
  opened: boolean;
  toggle: () => void;
};
export const Header: FC<HeaderProps> = (props) => {
  const { opened, toggle } = props;
  const { t } = useTranslation();
  return (
    <div className="flex h-full items-center justify-between gap-2 px-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={toggle}
          aria-label={t('a11y.toggleNavigation')}
          aria-expanded={opened}
          aria-controls="app-navbar"
          className="inline-flex size-8 items-center justify-center rounded-md hover:bg-accent md:hidden"
        >
          {opened ? <X aria-hidden /> : <Menu aria-hidden />}
        </button>
        <Logo />
        {/* Below `md` the toggle appears and the header also carries the Docs
            and language controls. With a long locale (for example German
            "Dokumentation" and "Deutsch") they no longer fit on one row and
            overlapped the page content. The logo still identifies the app, so
            the wordmark goes rather than the control labels: showing the
            active language is the point of the language button. */}
        <span className="text-base font-semibold tracking-tight max-md:hidden">
          {t('apisix.dashboard')}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <DocsBtn />
        <SettingModalBtn />
        <LanguageMenu />
      </div>
    </div>
  );
};
