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
import de from '@/assets/plugin-descriptions/de.json';
import en from '@/assets/plugin-descriptions/en.json';
import es from '@/assets/plugin-descriptions/es.json';
import tr from '@/assets/plugin-descriptions/tr.json';
import zh from '@/assets/plugin-descriptions/zh.json';
import fallback from '@/assets/plugin-icons/default.svg?url';
import icons from '@/assets/plugin-icons/index.json';

const files = import.meta.glob<string>('../../assets/plugin-icons/*.svg', {
  eager: true,
  query: '?url',
  import: 'default',
});
const byFile = new Map(
  Object.entries(files).map(([path, url]) => [path.split('/').pop(), url])
);

export const pluginIcon = (name: string) =>
  byFile.get((icons as Record<string, string>)[name]) ?? fallback;

const descriptions: Record<string, Record<string, string>> = {
  de,
  en,
  es,
  tr,
  zh,
};

/** What a plugin is for, in English where there is no translation. */
export const pluginDescription = (name: string, language: string) =>
  descriptions[language.split('-')[0]]?.[name] ?? descriptions.en[name];

export const matchesPlugin = (name: string, search: string) =>
  name.toLowerCase().includes(search.trim().toLowerCase());
