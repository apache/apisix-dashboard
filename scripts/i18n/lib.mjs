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
// The checks behind `pnpm i18n:check`, see src/locales/README.md.

import ts from 'typescript';

export const flatten = (tree, prefix = '', out = {}) => {
  for (const [key, value] of Object.entries(tree)) {
    if (value && typeof value === 'object')
      flatten(value, `${prefix}${key}.`, out);
    else out[prefix + key] = value;
  }
  return out;
};

const placeholders = (text) =>
  [...String(text).matchAll(/\{\{\s*([\w.]+)|<\/?(\w+)\/?>/g)]
    .map((m) => m[1] ?? `<${m[2]}>`)
    .sort()
    .join();

const isProse = (text) => /\p{L}/u.test(String(text));

/**
 * Compares every locale with the English one. `same` lists, per locale, the
 * texts that are meant to read as in English, such as `URI`.
 */
export const compareLocales = (english, locales, same) => {
  const base = flatten(english);
  const problems = [];
  const everywhere = same['*'] ?? [];
  const used = new Set();
  for (const [lang, tree] of Object.entries(locales)) {
    const texts = flatten(tree);
    const allowed = new Set([...everywhere, ...(same[lang] ?? [])]);
    const kept = new Set();
    for (const [key, source] of Object.entries(base)) {
      const text = texts[key];
      if (text === undefined) {
        problems.push(`${lang}: missing ${key}`);
        continue;
      }
      if (String(text).trim() === '' && String(source).trim() !== '') {
        problems.push(`${lang}: empty ${key}`);
      }
      if (placeholders(text) !== placeholders(source)) {
        problems.push(`${lang}: other placeholders than English in ${key}`);
      }
      if (
        String(text).toLowerCase() === String(source).toLowerCase() &&
        isProse(source)
      ) {
        if (allowed.has(source)) kept.add(source);
        else problems.push(`${lang}: not translated ${key}: ${source}`);
      }
    }
    for (const key of Object.keys(texts)) {
      if (!(key in base)) problems.push(`${lang}: not in English ${key}`);
    }
    for (const text of same[lang] ?? []) {
      if (!kept.has(text)) {
        problems.push(
          `${lang}: nothing reads "${text}" as in English any more`
        );
      }
    }
    kept.forEach((text) => used.add(text));
  }
  for (const text of everywhere) {
    if (!used.has(text)) {
      problems.push(`*: nothing reads "${text}" as in English any more`);
    }
  }
  return problems;
};

const PLURAL = /_(zero|one|two|few|many|other)$/;

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const at = (node) => {
  const sf = node.getSourceFile();
  const { line } = sf.getLineAndCharacterOfPosition(node.getStart());
  return `${sf.fileName}:${line + 1}`;
};

const calledName = (call) => {
  const callee = call.expression;
  if (ts.isIdentifier(callee)) return callee.text;
  return ts.isPropertyAccessExpression(callee) ? callee.name.text : '';
};

const hasCast = (node) =>
  (ts.isAsExpression(node) && node.type.getText() !== 'const') ||
  Boolean(ts.forEachChild(node, (child) => hasCast(child) || undefined));

/**
 * The keys that the sources ask for, read from the types of what is given to
 * `t` and to `i18nKey`. A cast or a plain `string` hides which keys are meant,
 * so both are reported.
 */
export const collectUsedKeys = (program, files) => {
  const checker = program.getTypeChecker();
  const keys = new Set();
  const patterns = [];
  const problems = [];
  const take = (node) => {
    if (hasCast(node)) {
      problems.push(`${at(node)}: a cast hides the keys of ${node.getText()}`);
      return;
    }
    const type = checker.getTypeAtLocation(node);
    for (const part of type.isUnion() ? type.types : [type]) {
      if (part.isStringLiteral()) keys.add(part.value);
      else if (part.flags & ts.TypeFlags.TemplateLiteral) {
        patterns.push(new RegExp(`^${part.texts.map(escape).join('.+')}$`));
      } else if (!(part.flags & ts.TypeFlags.Undefined)) {
        problems.push(
          `${at(node)}: cannot tell the keys of ${node.getText()}, its type is ${checker.typeToString(part)}`
        );
      }
    }
  };
  const visit = (node) => {
    if (
      ts.isCallExpression(node) &&
      calledName(node) === 't' &&
      node.arguments[0]
    ) {
      take(node.arguments[0]);
    }
    if (ts.isJsxAttribute(node) && node.name.getText() === 'i18nKey') {
      const value = node.initializer;
      if (ts.isStringLiteral(value)) keys.add(value.text);
      else take(value.expression);
    }
    ts.forEachChild(node, visit);
  };
  files.forEach((file) => visit(program.getSourceFile(file)));
  return { keys, patterns, problems };
};

export const findUnusedKeys = (english, { keys, patterns }) =>
  Object.keys(flatten(english)).filter((key) => {
    const base = key.replace(PLURAL, '');
    return (
      !keys.has(key) && !keys.has(base) && !patterns.some((p) => p.test(base))
    );
  });

// attributes and properties whose value is read by a person
const SHOWN =
  /^(title|label|header|legend|alt|message|description|summary|tooltip|aria-label|aria-description|aria-valuetext|\w*(Label|Title|Text|Tooltip|Message|Description)|\w+_error|\w*[pP]laceholder)$/;

const IGNORE = 'i18n-ignore:';

const literalText = (node) => {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
    return node.text;
  }
  if (ts.isTemplateExpression(node)) {
    return [
      node.head.text,
      ...node.templateSpans.map((s) => s.literal.text),
    ].join(' ');
  }
  return undefined;
};

/** The literals that an expression can end up as. */
const literalsOf = (node) => {
  if (literalText(node) !== undefined) return [node];
  if (ts.isParenthesizedExpression(node)) return literalsOf(node.expression);
  if (ts.isConditionalExpression(node)) {
    return [...literalsOf(node.whenTrue), ...literalsOf(node.whenFalse)];
  }
  if (ts.isBinaryExpression(node)) {
    const op = node.operatorToken.kind;
    if (op === ts.SyntaxKind.AmpersandAmpersandToken)
      return literalsOf(node.right);
    if (
      op === ts.SyntaxKind.BarBarToken ||
      op === ts.SyntaxKind.QuestionQuestionToken ||
      op === ts.SyntaxKind.PlusToken
    ) {
      return [...literalsOf(node.left), ...literalsOf(node.right)];
    }
  }
  return [];
};

const ignored = (node) => {
  const sf = node.getSourceFile();
  const lines = sf.text.split('\n');
  const { line } = sf.getLineAndCharacterOfPosition(node.getStart());
  return [lines[line], lines[line - 1]].some((l) => l?.includes(IGNORE));
};

/**
 * Text that is written into the code where a person reads it, instead of going
 * through a key. `terms` are names that read the same in every language, and
 * `keys` are the translation keys, which the code may hold as plain strings.
 */
export const findInlineText = (
  sourceFile,
  { terms = [], keys = [], checker } = {}
) => {
  const known = new Set([...terms, ...keys]);
  const found = [];
  const report = (node, text) => {
    const shown = text.replace(/\s+/g, ' ').trim();
    if (!/\p{L}{2,}/u.test(shown) || known.has(shown) || ignored(node)) return;
    found.push(`${at(node)}: ${shown}`);
  };
  // a literal of a closed set of values is a value, not prose
  const isValue = (node) => {
    const expected = checker?.getContextualType(node);
    if (!expected) return false;
    const parts = expected.isUnion() ? expected.types : [expected];
    return parts.some((p) => p.isStringLiteral());
  };
  const check = (expression) => {
    for (const node of literalsOf(expression)) {
      if (!isValue(node)) report(node, literalText(node));
    }
  };
  const visit = (node) => {
    if (ts.isJsxText(node)) report(node, node.text);
    if (
      ts.isJsxExpression(node) &&
      node.expression &&
      !ts.isJsxAttribute(node.parent)
    ) {
      check(node.expression);
    }
    if (
      ts.isJsxAttribute(node) &&
      node.initializer &&
      SHOWN.test(node.name.getText())
    ) {
      const value = node.initializer;
      if (ts.isStringLiteral(value)) report(value, value.text);
      else if (value.expression) check(value.expression);
    }
    if (ts.isPropertyAssignment(node)) {
      const name = node.name.getText().replace(/^['"]|['"]$/g, '');
      if (SHOWN.test(name)) check(node.initializer);
    }
    if (ts.isCallExpression(node)) {
      const callee = node.expression.getText();
      if (/^toast(\.\w+)?$/.test(callee) && node.arguments[0])
        check(node.arguments[0]);
      // the message of a zod rule, as in `.min(1, 'Too short')`
      const rule = callee.match(
        /\.(refine|min|max|length|regex|email|url|nonempty)$/
      )?.[1];
      if (rule) {
        // these take nothing but the message
        const alone = ['email', 'url', 'nonempty'].includes(rule);
        const last = node.arguments.at(-1);
        if (last && (alone || node.arguments.length > 1)) check(last);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return found;
};
