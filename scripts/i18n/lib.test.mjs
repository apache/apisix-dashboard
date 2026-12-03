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
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

import {
  collectUsedKeys,
  compareLocales,
  findInlineText,
  findUnusedKeys,
} from './lib.mjs';

const english = { a: { hello: 'Hello {{name}}', uri: 'URI' } };

const programOf = (code) => {
  const options = { noEmit: true, jsx: ts.JsxEmit.Preserve, noLib: true };
  const host = ts.createCompilerHost(options);
  const read = host.getSourceFile.bind(host);
  host.getSourceFile = (name, target) =>
    name === 'x.tsx'
      ? ts.createSourceFile(name, code, target, true)
      : read(name, target);
  return ts.createProgram(['x.tsx'], options, host);
};

const inline = (code, options) => {
  const program = programOf(code);
  return findInlineText(program.getSourceFile('x.tsx'), {
    checker: program.getTypeChecker(),
    ...options,
  });
};

describe('compareLocales', () => {
  const compare = (texts, same = {}) =>
    compareLocales(english, { de: { a: texts } }, same);

  it('accepts a translation and the texts that stay as in English', () => {
    expect(
      compare({ hello: 'Hallo {{name}}', uri: 'URI' }, { '*': ['URI'] })
    ).toEqual([]);
  });

  it('reports a missing key and a key that English does not have', () => {
    expect(compare({ hello: 'Hallo {{name}}', old: 'Alt' })).toEqual([
      'de: missing a.uri',
      'de: not in English a.old',
    ]);
  });

  it('reports a text left in English and other placeholders', () => {
    expect(compare({ hello: 'Hallo {{nom}}', uri: 'URI' })).toEqual([
      'de: other placeholders than English in a.hello',
      'de: not translated a.uri: URI',
    ]);
  });

  it('reports English that differs only in case', () => {
    expect(compare({ hello: 'HELLO {{name}}', uri: 'Adresse' })).toEqual([
      'de: not translated a.hello: Hello {{name}}',
    ]);
  });

  it('reports an allowed text that nothing uses', () => {
    expect(
      compare({ hello: 'Hallo {{name}}', uri: 'Adresse' }, { de: ['URI'] })
    ).toEqual(['de: nothing reads "URI" as in English any more']);
  });
});

describe('keys of the sources', () => {
  const unused = (code) => {
    const used = collectUsedKeys(programOf(code), ['x.tsx']);
    return {
      problems: used.problems.length,
      unused: findUnusedKeys(english, used),
    };
  };
  const t = "declare const t: (key: 'a.hello' | 'a.uri') => string;";

  it('follows constants, unions and templates', () => {
    expect(unused(t + " const p = 'a'; t(`${p}.hello`);")).toEqual({
      problems: 0,
      unused: ['a.uri'],
    });
    expect(
      unused(t + " declare const k: 'hello' | 'uri'; t(`a.${k}`);")
    ).toEqual({ problems: 0, unused: [] });
  });

  it('reports keys that it cannot tell', () => {
    expect(unused(t + ' declare const k: any; t(k);').problems).toBe(1);
    expect(
      unused(t + " declare const k: any; t(`a.${k as 'uri'}`);").problems
    ).toBe(1);
  });
});

describe('findInlineText', () => {
  it.each([
    ['<p>Save changes</p>'],
    ['<p>{busy ? "Saving" : null}</p>'],
    ['<input placeholder="Value" />'],
    ['<input aria-label={`${title} name`} />'],
    ['const column = { header: "Name" };'],
    ['z.string().min(1, "Too short");'],
    ['z.string().email("Bad address");'],
    ['z.array(x).nonempty("Required value");'],
    ['z.string({ required_error: "Name needed" });'],
    ['z.string().refine(ok, { message: "Not valid" });'],
    ['toast.error("Request failed");'],
  ])('reports %s', (code) => {
    expect(inline(code)).toHaveLength(1);
  });

  it.each([
    ['<p>{t("a.hello")}</p>'],
    ['<p className="text-sm">/</p>'],
    ['const column = { header: "URI" };'],
    ['const column = { label: "a.hello" };'],
    ['<p>\n  {/* i18n-ignore: a unit */}\n  ms\n</p>'],
  ])('accepts %s', (code) => {
    expect(inline(code, { terms: ['URI'], keys: ['a.hello'] })).toEqual([]);
  });

  it('accepts a literal of a closed set of values', () => {
    expect(
      inline('const o: { title: "left" | "right" } = { title: "left" };')
    ).toEqual([]);
  });
});
