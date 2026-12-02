# Plugin icons

Icons of the plugin cards, taken from the plugin page of [apache/apisix-website](https://github.com/apache/apisix-website) (Apache-2.0). `index.json` maps a plugin to a file here. A plugin without an entry gets `default.svg`.

- A file named after a plugin is one symbol of `website/static/js/plugin-icon.js`, which carries an MIT notice, kept in `licenses/LICENSE-plugin-icons.txt`.
- `ai.svg` and the files named after a vendor or a technology are from `website/static/img/integrations/`. They show marks of their owners, so use them only to name the integration.
- `default.svg` is `website/static/img/plugin/apisix.svg`.

The descriptions beside them are in `../plugin-descriptions/`: the `description` of the plugin page in [apache/apisix](https://github.com/apache/apisix) `docs/<lang>/latest/plugins/`, or the first paragraph of its description section where that field says nothing about the plugin. English and Chinese exist, and other languages show English. Both folders are copies, so a new plugin needs its entry added by hand.
