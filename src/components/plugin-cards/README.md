# Plugin cards

The cards of plugins: those of [Global Rules](../page-slice/global_rules/README.md) and Plugin Metadata (`../page-slice/plugin_metadata/`), and those of the plugin picker and the plugin field of a form (`form-slice/FormItemPlugins/PluginCardList.tsx`).

- `PluginTileGrid.tsx`: the toolbar (a `w-80` search by plugin name and the Add control), the alert with Retry, the skeletons, the grid (columns of at least 20rem that fill the row, six at most) and the empty state. The search is done in the browser, because both pages hold all their items.
- `PluginTile.tsx`: one card, with an optional switch, badges and a note. The actions are given by the page.
- `assets.ts`: the icon and the description of a plugin, from [the copied assets](../../assets/plugin-icons/README.md). The paths of `import.meta.glob` have to be relative, an alias fails the build.
- e2e: a card is `getByTestId('plugin-<name>')`. The cards of global rules also carry `data-rule`, because a plugin can have several.
