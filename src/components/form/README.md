# form

Forms are built with TanStack Form and the form fields of `@api7/ui-components/form`. This directory holds the form hook of the app and the fields only this app needs.

## Writing a form

```tsx
const form = useAppForm({
  defaultValues,
  validators: { onChange: APISIXProtos.ProtoPost },
  onSubmit: async ({ value }) => {
    await save.mutateAsync(APISIXProtos.ProtoPost.parse(value));
  },
});

return (
  <form.AppForm>
    <form noValidate onSubmit={(e) => { e.preventDefault(); void form.handleSubmit(); }}>
      <FormPartProto form={form} fields={{ content: 'content' }} />
      <form.SubmitButton>Add</form.SubmitButton>
    </form>
  </form.AppForm>
);
```

## Things to know

- **Parse on submit.** TanStack Form validates with the schema but passes the raw values to `onSubmit`. A zod schema with `transform`, `default` or stripped keys only takes effect when the submit handler calls `schema.parse(value)`. Without it the request body differs from what the schema describes. Type `defaultValues` with `z.input<typeof schema>`, because the validator is typed by the input of the schema.
- **Errors show after a field is touched.** Submitting marks every field as touched, so all errors show then. The library `SubmitButton` is disabled while the form is invalid, so after the first invalid edit the button stays disabled until the form is valid again.
- **No unregistering.** A field that is not rendered anymore keeps its value in the form. The submit schema is what drops values that the current choice does not use, as the manager fields of a secret show. Write the schema so that it does.
- **Shared parts.** A part that renders fields of a form is written with `withFieldGroup` (bound with `fields={{ name: 'path' }}`, so it works for any form that has these fields) or with `withForm` (needs the exact form values type, used when the values are a union). A part used by several forms must keep its default props optional in the `props` type.
- **Read-only mode.** Wrap the fields in `FormDisabledScope`. It is a native disabled fieldset, so the values stay in the form.
- **Editing a stored resource.** Pass the loaded data as `defaultValues` and call `form.reset(data)` when the data changes. The unsaved changes guard compares the values with the default values, so the reset sets the reference that later edits are compared to.
- **Unsaved changes.** `useUnsavedChangesGuard(form, { disabled })` blocks navigation and tab close while the values differ from the defaults. The comparison is `isFormDirty` from `src/utils/form-dirty.ts`, which treats unset values, empty strings and empty lists as equal, so typing into an optional field and clearing it again is not a change. Call the returned `bypass()` before the redirect that follows a successful submit. `useEditCancelGuard` asks for confirmation before Cancel on a tab of a service throws changes away.
- **Accessibility in e2e.** A modal dialog hides the rest of the page from role queries, so assert on the page behind it after the dialog closes. See `../confirm/README.md`.

## Layout of a form

- The fields of the library bring no margin, and preflight removes the browser defaults. `FormSection` and `FormDisabledScope` space their direct children with `FORM_ROWS` (`rows.ts`). A new wrapper that holds several fields needs the same class, or the fields touch.
- The id of a resource is entered only when adding it, in `form-slice/FormSectionGeneral.tsx`. Editing has no such section, because the header shows the id and the timestamps.

## Card layout

These apply where `useFormCards()` is true.

- **Optional fields** take `{...useOptional()}`. The marker is hidden from the accessible name, so e2e finds a field by its label alone.
- **Sections that exist only while on** are `form-slice/ToggleSection.tsx`: timeout, keepalive pool, client certificate and the upstream of a service or route. Switching off takes the values out of the form, so nothing of them is sent, and switching on puts them back. A stored value switches its section on.
- **The source of an upstream** is a radio (`form-slice/UpstreamSource.tsx` and `FormSectionUpstream.tsx`): an existing upstream, nodes or service discovery. Only the chosen source stays in the values, and nothing is touched until the user chooses, so saving a stored resource unchanged sends what was stored.
- **Rarely needed fields** are in `form-slice/AdvancedSection.tsx`. Closing it keeps the values, and it starts open when one of them is set.
- **A reference to another resource** is chosen from a list (`fields/ResourceRefField.tsx`), see `ResourceRefField` below.
- **A refused save** is repeated at the top of the form by `SaveError.tsx`.

## App fields

| Field | Use |
| --- | --- |
| `PasswordField` | A text field masked until the toggle button is pressed. The toggle is named after the field label, for example `Show Token`, so `getByLabel('Token')` in e2e needs `exact: true` to find the input only. |
| `TagsField` | A combobox without a list to pick from: free text becomes a chip on Enter or blur. A comma does not split a chip. `valueType="number"` stores whole numbers, written as plain digits. |
| `JsonEditorField` | A Monaco editor for a value that is JSON text. The schema of the form validates the text. Takes `readOnly`. |
| `JsonObjectField` | A JSON object as text, or a JSON array with `array`, where an empty text is `[]`. A valid object is the value at once, an empty text is `{}`, an invalid text keeps its error and is the value itself, so the schema of the form refuses the submit. |
| `NodesField` | The nodes of an upstream: a search by host, a tab for every priority, and a table whose rows are added and changed in a dialog (`fields/NodeDialog.tsx`). The dialog is a form in a portal inside another form, so its submit stops the event. Takes `readOnly`. |
| `NumberField` | The number field of the library, but an empty input is `undefined` instead of `null`. `integer` limits it to whole numbers. |
| `TextareaUploadField` | A textarea that can also be filled from a local file, with a size limit. |
| `LabelsField` | The `labels` of a resource as rows of a key and a value. While a row is incomplete or repeats a key, the value holds an entry that the labels schema refuses (`../label-rows.ts`), so the form cannot be saved. |
| `PluginsField` | The `plugins` object of a resource, with the plugin cards and the select and edit drawers (defined in `../form-slice/FormItemPlugins/`). With `readOnly` the cards offer nothing; keep the field outside `FormDisabledScope`: a disabled fieldset would also disable the search of the plugins. |
| `ResourceRefField` | The id of another resource (see `resource-ref.ts` for the kinds). A select that reads the list a page at a time as it is scrolled, with a link below that adds a resource in a new tab and a button that reads again. There is no search in it. A stored id is shown and kept even if it is on no page that was read, and one that nothing has gets a warning that does not block the submit. SSLs have no name, so they are told apart by SNI, type and id (`describeRef`). |
| `StatusField` | The `status` of a route or an SSL as a switch. Without a value it is on. |

`FormActions.tsx` holds the button row of a form and its cancel buttons. `FormCancelBtn` goes back to the list through the router, so the unsaved changes guard applies. `FormCancelButton` takes the `onClick` of `useEditCancelGuard` on a tab of a service. Both are `type="button"`. The row sits at the right: write the cancel button first and the submit button last, so that the order of focus is the order on screen.

Shared form parts live in `../form-slice/`. `FormPartBasic` takes a `before` slot that renders above the name. `FormSectionPlugins` takes `schema` (`consumer_schema` for credentials). A part that contains a plugins section, such as `FormPartConsumer` and `FormPartCredential`, takes `readOnly` and puts only its other fields in the disabled scope, so the plugin buttons keep working.

`FormPartUpstream` (in `../form-slice/FormPartUpstream/`) is bound with a prefix, `fields="upstream"`, so that the same part serves the upstream page and the inline upstream of a resource. Three things go with it. A new form starts from `withUpstreamDefaults`, which sets the select defaults the gateway applies anyway. A stored upstream is loaded with `produceToUpstreamForm(withUpstreamDefaults(data))`, which derives the two health check switches `__checksEnabled` and `__checksPassiveEnabled`. The submit handler calls `produceRmDisabledChecks` before `pipeProduce`, because the fields of a switched off section stay in the form. The nodes are edited by `NodesField`, which writes every keystroke to the form and keeps a node without a port without a port.

`FormSectionUpstream` (in `../form-slice/`) is the upstream of a service, route or stream route: the id of a stored upstream, or an inline upstream. Bind it with `fields={{ upstream_id: 'upstream_id', upstream: 'upstream' }}`. Inside a resource the health check switches live in `upstream`, and the resource schema drops them when it parses, so call `produceRmDisabledChecksOfNested` on the raw values before `schema.parse`, and load the stored resource with `toNestedUpstreamForm`. The section is always shown, so an untouched inline upstream holds only the defaults, and `produceRmEmptyUpstreamFields` removes it from the request.

`FormPartRoute` (in `../form-slice/`) is a whole route, bound with `fields={routeFields}` from `FormPartRoute/fields.ts`. `readOnly` disables it, and `hideService` leaves out the service, which keeps its value: a route below a service cannot be taken from it. The form only has `uris`, `hosts` and `remote_addrs`. The gateway allows a single value or a list, never both, so `produceSingleToLists` shows a stored `uri`, `host` or `remote_addr` in the list, and saving writes the list. `vars` and `filter_func` are behind `OnDemandField` until they have a value. `vars` is JSON text in the form: the schema rejects invalid text, so the Add and Save buttons stay disabled and the field shows the error. Load a stored route with `toNestedUpstreamForm` and `produceVarsToForm`, without defaults. A new route starts with status 1, priority 0 and `withUpstreamDefaults`. The HTTP methods are a multi select, so press Escape after picking in e2e to close its popup, because it covers the rest of the form. `FormSectionTimeout` is shared by an upstream and a route, and `FormSectionPlugins` shows `plugin_config_id` with `configId`.

`FormSectionService` (in `../form-slice/`) is the `service_id` of a route or a stream route, bound with `fields={{ service_id: 'service_id' }}`. `FormPartStreamRoute` is a whole stream route, bound with `fields={streamRouteFields}` from `FormPartStreamRoute/fields.ts`, with the same `readOnly` and `hideService` as the route part. It has no status and no `plugin_config_id`. `protocol.conf` is a JSON object and `protocol.logger` a JSON array, and `produceStreamRoute` drops `protocol` when it has no name. Load and submit a stream route as a route: `toNestedUpstreamForm` without defaults for a stored one, `withUpstreamDefaults` for a new one, `produceRmDisabledChecksOfNested` before `parse`.

`FormPartSSL` (in `../form-slice/`) only has `snis`, for the same reason as the lists of a route: `produceToSSLForm` shows a stored `sni` in the list, and saving writes the list.

The sections of a form are `FormSection` (a `fieldset` with a legend).

`JsonEditor` is the Monaco editor without any form library. It keeps the `window.__monacoEditor__` seam of the e2e helpers, so new Monaco editors must be created through it.

Monaco is loaded from the bundle, and only for JSON: `src/utils/monaco.ts` imports the editor API, the JSON language service and the features listed in `src/utils/monaco-features.ts`. Do not import from `monaco-editor` itself, and do not name the package as a `manualChunks` entry in `vite.config.ts`. Both pull in every language and the CSS, HTML and TypeScript workers. A new language needs its own register import and worker. After an upgrade of `monaco-editor`, compare the feature list with the imports of its `editor.main.js`.

The fields of the library (`TextField`, `TextareaField`, `NumberField`, `SelectField`, `ComboboxField`, `SwitchField` and the others) are available on `field` as well.

## Tests

There is no jsdom in this project, so fields and forms are covered by the e2e specs, and only pure functions have unit tests.
