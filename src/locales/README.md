# Translations

English (`en`) is the source language. `zh`, `de`, `es` and `tr` follow it key by key. `config/i18n.ts` loads the bundles.

## Check

`pnpm i18n:check` runs in the lint workflow. The code of the check is in `scripts/i18n/`, its unit tests run with `pnpm test`.

| Section of the report | Meaning | What to do |
| --- | --- | --- |
| Translations | A language misses a key, has a key that English does not have, leaves a value empty, uses other placeholders than English, or reads as English apart from the case of letters. | Translate the text. A text that is meant to read as in English goes into `sameAsEnglish` of `scripts/i18n/allowed.json`, under `*` for every language or under one language. An entry that nothing needs any more is reported too. |
| Keys that the code does not show | The argument of `t` or `i18nKey` is a plain `string`, or contains a cast. | Narrow the type to the keys that can occur, for example with `as const satisfies` on a lookup table or a union on a parameter. |
| Keys that nothing uses | No `t` or `i18nKey` under `src/` can ask for the key. | Delete it from every language. |
| Text without a key | A literal is written where a person reads it: JSX text, attributes and object properties such as `title`, `label`, `header` or `placeholder`, toast calls and messages of validation rules. | Add a key. A name that reads the same in every language, such as `URI`, goes into `terms` of `allowed.json`. A single exception takes an `i18n-ignore: <reason>` comment on the line or the line above. |

## Things to know

- The used keys come from the TypeScript types, so constants, unions and templates such as `` t(`${pre}.title`) `` count. A template over a union uses every key that the union can name.
- Only calls of a function named `t` and the `i18nKey` attribute count as use.
- The check for inline text goes by the names of attributes and properties. Text that reaches the screen under another name, for example the message of a thrown `Error`, is not seen.
- A validation message of a zod rule is translated when the rule runs. Pass it as a function, as in `.refine(rule, () => ({ message: t('form.validation.json') }))`, with `t` from `i18next`. A plain `{ message: t(...) }` is read once at module load, before the language is known.

## Texts of the component library

`@api7/ui-components` ships en-US and zh-CN. The texts for `de`, `es` and `tr` are in `<lang>/library.ts`, and `library.ts` hands them to the `ConfigProvider`. Each of those files has to hold every text of the library, so an upgrade that adds one fails the type check.

## Add a language

Add `<lang>/common.json` and `<lang>/library.ts`, register them in `config/i18n.ts` and `library.ts`, and add the language to the menu in `components/Header/LanguageMenu.tsx`.
