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
// pnpm i18n:check, see src/locales/README.md.

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import ts from 'typescript';

import {
  collectUsedKeys,
  compareLocales,
  findInlineText,
  findUnusedKeys,
  flatten,
} from './lib.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = join(here, '..', '..');
const json = (path) => JSON.parse(readFileSync(path, 'utf-8'));

const localesDir = join(root, 'src', 'locales');
const locales = Object.fromEntries(
  readdirSync(localesDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => [
      entry.name,
      json(join(localesDir, entry.name, 'common.json')),
    ])
);
const { en: english, ...others } = locales;
const allowed = json(join(here, 'allowed.json'));

const config = ts.getParsedCommandLineOfConfigFile(
  join(root, 'tsconfig.app.json'),
  {},
  { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => {} }
);
const program = ts.createProgram(config.fileNames, config.options);
const checker = program.getTypeChecker();
const src = join(root, 'src') + '/';
const files = config.fileNames.filter(
  (file) =>
    file.startsWith(src) &&
    /\.tsx?$/.test(file) &&
    !/\.(test|gen|d)\.tsx?$/.test(file) &&
    // texts of the component library, one file per language
    !file.startsWith(join(localesDir, '/'))
);

const used = collectUsedKeys(program, files);
const inline = {
  terms: allowed.terms,
  keys: Object.keys(flatten(english)),
  checker,
};
const sections = {
  Translations: compareLocales(english, others, allowed.sameAsEnglish),
  'Keys that the code does not show': used.problems,
  'Keys that nothing uses': findUnusedKeys(english, used),
  'Text without a key': files.flatMap((file) =>
    findInlineText(program.getSourceFile(file), inline)
  ),
};

let failed = 0;
for (const [title, problems] of Object.entries(sections)) {
  if (!problems.length) continue;
  failed += problems.length;
  console.error(`\n${title} (${problems.length})`);
  for (const problem of problems) {
    console.error(`  ${problem.replace(`${root}/`, '')}`);
  }
}
if (failed) {
  console.error(`\n${failed} i18n problems, see src/locales/README.md`);
  process.exit(1);
}
console.log('i18n: no problems');
