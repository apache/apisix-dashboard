# Plugin descriptions

One sentence or short paragraph per plugin, one file per language of the UI, shown on the [plugin cards](../../components/plugin-cards/README.md).

- `en.json` is the base. It is the `description` of the plugin page in [apache/apisix](https://github.com/apache/apisix) `docs/en/latest/plugins/`, or the first paragraph of its description section where that field says nothing about the plugin. `ai` and `example-plugin` have no page and are described from their source.
- The other files are translations of `en.json`. `descriptions.test.ts` fails when a language lacks a plugin.
- A new plugin needs its entry added to every file by hand. Should the Admin API schema come to carry descriptions, read them from there and drop these files.
