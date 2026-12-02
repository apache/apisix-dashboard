# Page skeleton

The frame around every page and the parts shared by pages, built from `@api7/ui-components` and Tailwind.

## What is here

- `AppShell.tsx`: the fixed header, the fixed navigation on the left and the page area. The header height and the navigation width come from `config/constant.ts` and reach the three areas as CSS variables, so their offsets cannot drift apart. Below the `md` width the navigation is hidden until the toggle in the header opens it.
- `Header/`: the logo, the navigation toggle, the Docs link, the settings button and the language menu. Docs is icon-only below `md` so that long locales still fit on one row. The language button keeps `a11y.selectLanguage` in its accessible name, followed by the visible language name.
- `Navbar.tsx`: one `SidebarItem` per entry of `config/navRoutes.ts`, rendered as a router `Link`. The icon is decorative, so the accessible name of a link is its label alone, which the POMs of every resource rely on.
- `UICommitSha.tsx`: the short commit of the UI build at the foot of the navigation, copied whole on click.
- `page/SettingsModal.tsx`: the admin key. The root error page mounts it as well, so that a refused key can be replaced there. The key being typed is a draft: Confirm checks it against the Admin API, stores it only when it is accepted, then loads the page again. A refused key keeps the dialog open with the reason. While no key was ever stored, `AdminKeyGate.tsx` shows only this dialog, above the router, so that no loader sends a request; skipping it stores an empty key, which serves an Admin API without key authentication. The dialog has no close button and ignores a click outside; its footer and the Escape key close it.
- `form/PasswordInput.tsx`: the masked input shared by the settings dialog and `PasswordField`.
- `page/PageError.tsx` and `page/DetailNotFound.tsx`: the generic error state with Retry, and the not-found state of a detail page with a link back to its list.

## Things to know

- A dialog of the library is modal, so everything behind it leaves the accessibility tree while it is open. An e2e step that looks for a role on the page behind a dialog has to close the dialog first.
- A link that looks like a button is a link for the accessibility tree. Locate it with `getByRole('link')`.
- Style an anchor or a router link with `buttonVariants()`. Do not render it through `Button`, whose Base UI parent forces button semantics.
- `Btn.tsx` has `RouteLinkBtn`, a router link styled by `buttonVariants()` (`variant`, `size`). `ToAddPageBtn` uses it, so the Add control of a list is a link for the accessibility tree and e2e locates it with `getByRole('link')`. A control that acts on the page is a `Button`, for example Edit, Delete and the plugin card buttons.
- `page/DeleteResourceBtn.tsx` asks through `confirm()` (see `confirm/README.md`) and takes `mode="detail"` for the header variant. After a delete it removes the cached queries that nothing on screen reads before it calls `onSuccess`, so `onSuccess` only has to navigate or to refetch the list that is shown. `page/Tabs.tsx` wraps the library tabs with `items`, a controlled `value` and `onChange`. `page/CopyableId.tsx` copies through the clipboard API and shows a tooltip.
- The detail page headers pass `PageHeader` an `extra` made of library `Button`s in a flex row.
- `form-slice/FormSection/` is a native `fieldset` with a `legend`, and `FormTOCBox` renders the table of contents next to the form. A section registers itself by the `form-section` class and its `data-label` and `data-depth`, only a string `legend` gets an entry, and the contents are rescanned (debounced) whenever the children of a section change or a section unmounts. The active entry is the first section on screen, found with an `IntersectionObserver`. The `nav` is named by `a11y.tableOfContents`, so `getByLabel('Content')` in e2e matches it too: use `exact: true` for a field whose label is a part of that name.
- The plugin UI (`form-slice/FormItemPlugins/`) and `page/RouteTestDrawer` use the library `Drawer`. The plugin editor drawer ignores Escape on purpose, because the editor uses it for its own popups, and every other way to close it asks for confirmation when there are edits. The confirm dialogs open above a drawer, because both layers are portals and the later one paints on top.
- `styles/tailwind.css` imports Tailwind's preflight into the `base` layer, so a bare `h1`, `p`, `ul`, `a` or `button` has no browser default style: give it the classes it needs.

## Tables

Every list page is a `DataTable` of the library with its columns written in the page. The shared parts are in `page/`, and a page that adds a list copies the shape of `routes/protos/index.tsx`.

- **Pagination in the address.** `hooks/useTableSearch.ts` reads and writes `page` and `page_size` and replaces the history entry. The search schema of each list route fills in the defaults, so the address of a list always carries both. `pageSearchSchema` turns a page size that is not in `LIST_PAGE_SIZES` (`config/constant.ts`) and a page that is not a positive integer into the defaults, so the rows asked for always match the size the table shows. The list hooks use `useSuspenseQuery`, and the route loader waits for a page change, so the table never shows the rows of the previous page.
- **Stable columns.** Cells are components, so columns made on every render would remount them and close an open row menu when the page refreshes. Pass the columns through `hooks/useStableColumns.ts`.
- **Fixed layout.** Give the table `[&_table]:table-fixed` and a `min-w`, and every column but one a width in `meta.className`. Text that a user typed goes through `TableText`, which keeps one line and puts the whole text in `title`. `TableTime` shows an epoch seconds value as `RelativeTime`, or a dash when it is not a number.
- **Row links and menus.** The first column is the identifier, a `TableLink` to the detail page inside `CopyableId`. Every other action goes into `RowActions`, a menu named `Actions for <row>`, with the destructive items last. `DeleteResourceMenuItem` is the Delete item. After a delete, go back one page when the deleted row was the only one of a page that is not the first.
- **Empty state.** `empty={<ListEmptyState resource="..." />}` keeps the header of the table and puts the message and the Add link in the body.
- **A list without pages.** The credentials of a consumer come in one answer, so that list uses `hidePagination`.
- **e2e.** A row has one link, `row.getByRole('link')`, and the identifier is its name, so a locator for an id-keyed row uses `getByRole('link', { name: id, exact: true })`: the `Actions for <id>` cell would match a cell locator as well. `e2e/utils/ui/list-rows.ts` opens the menu of a row and chooses Delete, and the pagination helper finds the size select by `Rows per page` and the pages by `Page <n>`.
