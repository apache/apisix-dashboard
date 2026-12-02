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
import { describe, expect, it } from 'vitest';

import de from './de.json';
import en from './en.json';
import es from './es.json';
import tr from './tr.json';
import zh from './zh.json';

describe('plugin descriptions', () => {
  it.each(Object.entries({ de, es, tr, zh }))(
    'describes in %s every plugin that English describes',
    (_, translated) => {
      expect(Object.keys(translated)).toEqual(Object.keys(en));
    }
  );

  it.each(Object.entries({ de, en, es, tr, zh }))(
    'has a sentence for every plugin in %s',
    (_, descriptions) => {
      const short = Object.entries(descriptions).filter(
        ([, text]) => text.length < 15
      );
      expect(short).toEqual([]);
    }
  );
});
