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
import type { Locale, useMessages } from '@api7/ui-components';

import { deLibrary } from './de/library';
import { esLibrary } from './es/library';
import { trLibrary } from './tr/library';

/**
 * Every text of the component library. A text that a new version of the
 * library adds is a type error here until each language has it.
 */
export type LibraryMessages = ReturnType<typeof useMessages>;

type LibraryLocale = { locale: Locale; messages?: LibraryMessages };

// The library ships en-US and zh-CN. The app brings the other languages.
const library: Record<string, LibraryLocale> = {
  zh: { locale: 'zh-CN' },
  tr: { locale: 'en-US', messages: trLibrary },
  es: { locale: 'en-US', messages: esLibrary },
  de: { locale: 'en-US', messages: deLibrary },
};

export const libraryLocale = (lng: string): LibraryLocale =>
  library[lng] ?? { locale: 'en-US' };
