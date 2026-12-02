# Plugin cards

The cards of plugins: those of [Global Rules](../page-slice/global_rules/README.md) and Plugin Metadata (`../page-slice/plugin_metadata/`), and those of the plugin picker and the plugin field of a form (`form-slice/FormItemPlugins/PluginCardList.tsx`).

- `PluginTileGrid.tsx`: the toolbar (a `w-80` search by plugin name and the Add control), the alert with Retry, one row of skeletons at any width, the grid (columns of at least 20rem that fill the row, six at most) and the empty state. The search is done in the browser, because both pages hold all their items.
- `PluginTile.tsx`: one card, with an optional switch and status line. The actions are given by the page. Every card has the same parts at the same places (title with the status below it, two lines of description or a placeholder, actions), so that all cards of all pages are as high. Put anything more about a card into the status line, whose tooltip takes whole sentences, not into another row.
- `assets.ts`: the icon and the description of a plugin, from [the copied icons](../../assets/plugin-icons/README.md) and [the descriptions in every language](../../assets/plugin-descriptions/README.md). The paths of `import.meta.glob` have to be relative, an alias fails the build.
- `styles/global.css` reserves the place of the scrollbar, because a page that scrolls and one that does not would otherwise give the same grid other column widths.
- e2e: a card is `getByTestId('plugin-<name>')`. The cards of global rules also carry `data-rule`, because a plugin can have several.
