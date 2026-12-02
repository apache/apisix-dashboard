# Page skeleton

The frame around every page, built from `@api7/ui-components` and Tailwind.

## What is here

- `AppShell.tsx`: the fixed header, the fixed navigation on the left and the page area. The header height and the navigation width come from `config/constant.ts` and reach the three areas as CSS variables, so their offsets cannot drift apart. Below the `md` width the navigation is hidden until the toggle in the header opens it.
- `Header/`: the logo, the navigation toggle, the Docs link, the settings button and the language menu. Docs is icon-only below `md` so that long locales still fit on one row. The language button keeps `a11y.selectLanguage` in its accessible name, followed by the visible language name.
- `Navbar.tsx`: one `SidebarItem` per entry of `config/navRoutes.ts`, rendered as a router `Link`. The icon is decorative, so the accessible name of a link is its label alone, which the POMs of every resource rely on.
- `page/SettingsModal.tsx`: the admin key and the UI commit. The root error page mounts it as well, because on a fresh install every request answers 401 until the key is entered. It refreshes the queries once the typing has paused, and also when the dialog unmounts with a refresh pending (`hooks/useDebouncedCallback.ts`).
- `form/PasswordInput.tsx`: the masked input shared by the settings dialog and `PasswordField`.
- `page/PageError.tsx` and `page/DetailNotFound.tsx`: the generic error state with Retry, and the not-found state of a detail page with a link back to its list.

## Things to know

- A dialog of the library is modal, so everything behind it leaves the accessibility tree while it is open. An e2e step that looks for a role on the page behind a dialog has to close the dialog first.
- A link that looks like a button is a link for the accessibility tree. Locate it with `getByRole('link')`.
- Style an anchor or a router link with `buttonVariants()`. Do not render it through `Button`, whose Base UI parent forces button semantics.
- `Btn.tsx` has `RouteLinkBtn`, a router link styled by `buttonVariants()` (`variant`, `size`). `ToAddPageBtn` and `ToDetailPageBtn` use it, so the Add and View controls of a list are links for the accessibility tree and e2e locates them with `getByRole('link')`. A control that acts on the page is a `Button`, for example Edit, Delete and the plugin card buttons.
- `page/DeleteResourceBtn.tsx` asks through `confirm()` (see `confirm/README.md`) and takes `mode="detail"` for the header variant. `page/Tabs.tsx` wraps the library tabs with `items`, a controlled `value` and `onChange`. `page/CopyableId.tsx` copies through the clipboard API and shows a tooltip.
- The detail page headers pass `PageHeader` an `extra` made of library `Button`s in a flex row.
- The plugin UI and the form sections still use Mantine, until their own layers are migrated.
