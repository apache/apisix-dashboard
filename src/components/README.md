# Page skeleton

The frame around every page and the parts shared by pages, built from `@api7/ui-components` and Tailwind.

## What is here

- `AppShell.tsx`: the fixed header, the fixed navigation on the left and the page area, which is a grey canvas (`bg-page`) behind the cards. The header height and the navigation width come from `config/constant.ts` and reach the three areas as CSS variables, so their offsets cannot drift apart. Below the `md` width the navigation is hidden until the toggle in the header opens it.
- `Header/`: the logo, the navigation toggle, the Docs link, the settings button and the language menu. Docs is icon-only below `md` so that long locales still fit on one row. The language button keeps `a11y.selectLanguage` in its accessible name, followed by the visible language name.
- `UIProvider.tsx`: the toaster and the confirm dialogs. It keeps the document's `lang` attribute and the component library in sync with the selected language. See [Texts of the component library](../locales/README.md#texts-of-the-component-library).
- `Navbar.tsx`: one `SidebarItem` per entry of `config/navRoutes.ts`, rendered as a router `Link`. The icon is decorative, so the accessible name of a link is its label alone, which the POMs of every resource rely on.
- `UICommitSha.tsx`: the short commit of the UI build at the foot of the navigation, copied whole on click.
- `page/SettingsModal.tsx`: the admin key. The root error page mounts it as well, so that a refused key can be replaced there. The key being typed is a draft: Confirm checks it against the Admin API, stores it only when it is accepted, then loads the page again. A refused key keeps the dialog open with the reason. While no key was ever stored, `AdminKeyGate.tsx` shows only this dialog, above the router, so that no loader sends a request; skipping it stores an empty key, which serves an Admin API without key authentication. The dialog has no close button and ignores a click outside; its footer and the Escape key close it.
- `form/PasswordInput.tsx`: the masked input shared by the settings dialog and `PasswordField`.
- `page/PageError.tsx` and `page/DetailNotFound.tsx`: the generic error state with Retry, and the not-found state of a stored resource with a link back to its list.

## Things to know

- A dialog of the library is modal, so everything behind it leaves the accessibility tree while it is open. An e2e step that looks for a role on the page behind a dialog has to close the dialog first.
- A link that looks like a button is a link for the accessibility tree. Locate it with `getByRole('link')`.
- Style an anchor or a router link with `buttonVariants()`. Do not render it through `Button`, whose Base UI parent forces button semantics.
- `Btn.tsx` has `RouteLinkBtn`, a router link styled by `buttonVariants()` (`variant`, `size`). `ToAddPageBtn` uses it, so the Add control of a list is a link for the accessibility tree and e2e locates it with `getByRole('link')`. A control that acts on the page is a `Button`, for example Test, Actions and the plugin card buttons. Edit and Delete of a resource are items of its `Actions` menu, so e2e locates them with the `menuitem` role.
- `page/DeleteResourceBtn.tsx` exports `DeleteResourceMenuItem`, the Delete item of a menu of actions, which asks through `confirm()` (see `confirm/README.md`). After a delete it drops the cache as every write does (see [Cached data after a write](#cached-data-after-a-write)) before it calls `onSuccess`, so `onSuccess` only has to navigate or to refetch the list that is shown. `ResourceActions` (`page/ResourceHeader.tsx`) also reads the lists again once its `onDeleted` is done, because the list under a drawer is on screen the whole time. `page/Tabs.tsx` wraps the library tabs with `items`, a controlled `value` and `onChange`. `page/CopyableId.tsx` copies through the clipboard API and shows a tooltip.
- `form-slice/FormSection/` is a native `fieldset` with a `legend`, drawn as a card inside drawers and form pages.
- The plugin UI (`form-slice/FormItemPlugins/`) and `page/RouteTestDrawer` use the library `Drawer`. The plugin editor drawer ignores Escape on purpose, because the editor uses it for its own popups, and every other way to close it asks for confirmation when there are edits. The confirm dialogs open above a drawer, because both layers are portals and the later one paints on top.
- Buttons keep their default size. `size="sm"` is only for a button that sits in a line of text, such as Retry in an alert, Clear filters, View ID and the back link.
- `form/JsonEditor.tsx` is marked with `data-base-ui-swipe-ignore`, because a mouse drag inside a drawer swipes it away. Mark any other area where a drag means something else. `fill` makes the editor take the rest of a flex column, and it offers Format unless it is in another language.
- `styles/tailwind.css` imports Tailwind's preflight into the `base` layer, so a bare `h1`, `p`, `ul`, `a` or `button` has no browser default style: give it the classes it needs.

## Page layout

Every page sits on cards. The shape, shadow and inset of a card are the `rounded-container`, `shadow-card` and `spacing-workspace` tokens of `styles/tailwind.css`.

| Page | Structure | Parts |
| --- | --- | --- |
| A list, global rules, plugin metadata | one card with the title; the Add control is above the table or the cards | `page/ContentCard.tsx` |
| Adding or editing a route, stream route, upstream, consumer, credential, consumer group, plugin config, secret or proto | a drawer over the list | `page/ResourceDrawer.tsx`, `page/FormDrawer.tsx` |
| Adding or editing a service or an SSL | a page of its own, with an arrow back beside the title; a stored SSL has its ID, times and `Actions` below | `page/FormPage.tsx` |
| A service or a consumer, on one of its tabs | a Back link, a header card, and a card with the tabs and the page | `page/ParentResourceFrame.tsx` |

- **Form widths are not chosen per page.** A form page uses `FORM_COLUMN_WIDTH` (`form-slice/FormSection/width.ts`) and a drawer the large size of the library.
- **Drawers belong to addresses.** `/<resource>/add` and `/<resource>/<id>` show the list with the drawer over it. The layout route (`route.tsx`) draws the list and an `Outlet`, and its `index.tsx` is empty. Link to a drawer with `search={true}` and close it by navigating back with `search: true`, so that the page and the conditions of the list stay. Closing is a navigation, so the unsaved changes guard asks first; call its `bypass()` after a successful save, and navigate with `ignoreBlocker` after a delete. A stored resource is open for editing at once, there is no read-only view. A missing one is shown in the drawer by `page/genDrawerErrorComponent.tsx`.
- **A plugin config and the plugins of a route are not alternatives.** The gateway merges them, and a plugin of the route replaces the one of the same name, so the form offers both together.
- **The actions on a stored resource** of a drawer are the `actions` of `FormDrawer`, at the right. Testing a route is one of them, and the row menu of the route lists offers Edit, Test and Delete.
- **Switching a resource off from a list.** Routes and SSLs have a `status`. Their row menus offer Disable or Enable (`page/StatusRowAction.tsx`), which asks first and sends only the status with `PATCH`.
- **Collapsible panels cut off focus rings**, since the panel of the library hides what overflows. `form-slice/AdvancedSection.tsx` makes room for them.
- **Plugin cards have no read-only view.** A card offers Edit and Delete, with a switch where a plugin can be turned off. The cards of a form are two to a row, and their switch changes `_meta.disable` in the form, which is saved with it. A credential has no switch, since it only holds how a consumer is recognised.
- **Card layout of forms.** Inside `FormDrawer` and `FormPage`, `FormCardsContext` (`form/form-cards.tsx`) is on: `FormSection` is a card with a title bar. `FormActions` of a drawer stays at the bottom of the drawer however short the form is, which needs `FormDrawer` to stretch the `form` element to the height of its body. See [Card layout](form/README.md#card-layout).
- **Titles carry what the resource is for**: `ContentCard`, `AddDrawer` and `StepHeader` (`page/ResourcePage.tsx`) take the text `sourceDescriptions.<resource>`.
- **Headers read without suspending.** The header of a drawer or page takes its record from `useQuery` with the same options as the form's `useSuspenseQuery`, so it shows the ID until the data arrives and changes with every refetch. A failed load is thrown by the form and handled by the route.
- **Service pages.** `/services/<id>` has the tabs Routes, Stream Routes, Upstream and Plugins. Upstream is a section of the service that is saved on its own tab (`page-slice/services/ServiceEditForm.tsx`). Plugins is a search, an Add button and the plugin cards or the empty state, and adding, changing, switching or deleting one saves at once (`ServicePlugins.tsx`). The rest of the service (name, description, labels, hosts, WebSocket and script) is edited on the page `/services/<id>/edit`, which the frame is given as `onEdit`. Adding a service shows every section.
- **Saving a part of a service is a PATCH** of what was changed in the form (`page-slice/services/service-values.ts`). The gateway merges objects, so a key that was removed must be sent as `null`, which `utils/merge-patch.ts` does.
- **There is no read-only view.** The row of a list opens the resource for editing, and its row menu has Edit. The `Actions` Edit of a service opens `/services/<id>/edit` and that of a consumer the drawer `/consumers/<username>/edit`. A consumer has the Credentials tab.
- **A missing resource is not framed.** When the record of a service or a consumer answers 404, the frame renders only the card with the page, so the not-found panel stands alone.
- **Which pages are tabs** is given to the frame as the route ids of the tabs, first tab first.

## Cached data after a write

A route loader takes what is cached, however old, and `useSuspenseQuery` does not fetch again for a second. So every successful write drops the queries that nothing on screen reads, before the writer navigates (`config/query-client.ts`).

- A write that goes through `useMutation` gets this from the mutation cache of the client. A page does not invalidate lists itself.
- A write that calls `req` directly has to call `dropCachedQueries` after it succeeds, as `page/DeleteResourceBtn.tsx` does.
- Queries on screen are kept, so a page that shows what it has just changed refetches that query itself.
- A list that stays on screen under a drawer is read again with `refetchLists`. It finds the lists by `meta.list`, which the list query options of `apis/hooks.ts` carry, so a list query that is written by hand needs it too.
- i18next does not escape the values of a translation (`config/i18n.ts`), because React escapes what it renders. Never put a translation into `dangerouslySetInnerHTML`. `Trans` reads its sentence as markup, so a value of the user in it needs the escaping back, as in `page/DeleteConfirmText.tsx`.

## Tables

Every list page is a `ResourceList` (`page/ResourceList.tsx`): the search, the Add control, and a `DataTable` of the library with the columns that the page writes. `page/useResourceList.ts` gives it the rows. A page that adds a list copies the shape of `routes/consumer_groups/index.tsx`: name the conditions, pass the query options of the resource, write the columns. Tab pages below a service or a consumer render the list alone, without a card or a title.

- **Search is the server's.** A condition is a parameter of the Admin API (`SearchField` in `utils/list-search.ts`), and the browser never searches, filters or sorts rows itself. The Admin API has no parameter to sort by, so no header sorts and rows keep the order of the server. `name` and `uri` are regular expressions there, so `containsPattern` turns the typed text into "contains, in any case". `label` matches the key of a label, not its value. `service_id` and `upstream_id` are exact and exist for routes and stream routes only. A resource without the field answers such a condition with nothing, so offer a list only the conditions its resource has. An ability that is missing is added to APISIX first.
- **Toolbar.** The first condition of a list is its one search box, the others are inputs behind a Filters button that counts those that are on, and the Add control is at the end. A main search box is `w-80`, on a list as on a page of cards. Search boxes are `type="search"` and have no clear button of their own. Controls of a toolbar keep their default size, so they are as tall as the box.
- **State in the address.** `hooks/useListSearch.ts` keeps `page`, `page_size` and one key per condition, named as the API parameter. A default is not written, and a value that is not valid reads as the default. The history entry is replaced. Typing reaches the address after a pause and goes back to the first page, and a change of the address from elsewhere is taken into the boxes. A list route has no loader and no search schema.
- **Loading and failures.** The header and the boxes stay while other rows load, so the focus stays too, and the table body shows the loading state. A list that never loaded throws to the error page of the route. When reading again fails, the rows stay and an alert with Retry sits above the table.
- **Empty state.** `ListEmptyState` tells an empty resource, with a hint to add one, from a search that matches nothing.
- **Stable columns.** Cells are components, so columns made on every render would remount them and close an open row menu when the page refreshes. Pass the columns through `hooks/useStableColumns.ts`.
- **Fixed layout.** The table is `table-fixed`. Give `ResourceList` a `[&_table]:min-w-[...]` class, and every column but the first a width in `meta.className`. The cells are in `page/ListCells.tsx` and `page/TableCells.tsx`: text that a user typed goes through `TableText`, many short values through `ChipList`, labels through `LabelsCell`, and a time through `TableTime`.
- **Row links and menus.** The first column opens the resource: `IdentityCell` shows the name as the link with the ID below it, or the ID as the link when there is no name. Every other action goes into `RowActions`, a menu named `Actions for <row>`, with the destructive items last. `DeleteResourceMenuItem` is the Delete item, with `list.afterDelete` as its `onSuccess`.
- **Selection and bulk deletion.** `ResourceList` shows boxes to select rows when it is given `deleteTarget`, which names a row and the address it is deleted at. `page/useBulkSelection.tsx` holds the selection: it covers the shown page only and is dropped when the page or a condition changes, because the rows of other pages are not on screen to be checked before they are deleted. The Admin API deletes one resource a request, so `utils/bulk-delete.ts` deletes them in order, goes on after a refusal (such as an upstream that a route still uses) and counts a 404 as deleted. Refusals are listed above the table with the reason of the gateway, so those requests show no notification. `list.afterDelete` takes the number of rows that are gone, to leave a page that became empty. The cells of the boxes read the selection from a context, which keeps the columns stable.
- **A list without pages.** The credentials of a consumer come in one answer, so that list passes `paginated={false}`.
- **e2e.** The box of a row is named `Select <name or id>`. A row has one link, `row.getByRole('link')`, named by the name of the resource, or by its ID when it has none. A cell can hold a name, an ID and a copy button together, so locate the link and not an exact cell. The boxes are search boxes, named by their placeholder or label, and every one but the first is in the dialog that the Filters button opens. Rows come in the order of creation and other specs leave rows behind, so search for a row instead of expecting it on the first page. `e2e/utils/ui/list-rows.ts` opens the menu of a row and chooses Delete, and the pagination helper finds the size select by `Rows per page` and the pages by `Page <n>`.

## Pages of plugin cards

Global rules and plugin metadata are not lists but grids of cards, one per plugin. Before changing them, know [how the shared cards are built and located in e2e](plugin-cards/README.md), [what the gateway does with global rules](page-slice/global_rules/README.md#what-the-gateway-does), [what a write to a rule must respect](page-slice/global_rules/README.md#rules-for-changes) and [how rules are migrated](page-slice/global_rules/README.md#migration).
