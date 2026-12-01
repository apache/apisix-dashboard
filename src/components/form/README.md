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
- **Errors show after a field is touched.** Submitting marks every field as touched, so all errors show then.
- **No unregistering.** A field that is not rendered anymore keeps its value in the form. The submit schema is what drops values that the current choice does not use, as the manager fields of a secret show. Write the schema so that it does.
- **Shared parts.** A part that renders fields of a form is written with `withFieldGroup` (bound with `fields={{ name: 'path' }}`, so it works for any form that has these fields) or with `withForm` (needs the exact form values type, used when the values are a union). A part used by several forms must keep its default props optional in the `props` type.
- **Read-only mode.** Wrap the fields in `FormDisabledScope`. It is a native disabled fieldset, so the values stay in the form.
- **Detail pages.** Pass the loaded data as `defaultValues` and call `form.reset(data)` when the data changes. The unsaved changes guard compares the values with the default values, so the reset sets the reference that later edits are compared to.
- **Unsaved changes.** `useUnsavedChangesGuard(form, { disabled })` blocks navigation and tab close while the values differ from the defaults. Call the returned `bypass()` before the redirect that follows a successful submit. `useEditCancelGuard` asks for confirmation before the cancel of an edit mode throws changes away.
- **Accessibility in e2e.** A modal dialog hides the rest of the page from role queries, so assert on the page behind it after the dialog closes. See `../confirm/README.md`.

## App fields

| Field | Use |
| --- | --- |
| `PasswordField` | A text field masked until the toggle button is pressed. |
| `TagsField` | A list of free text tags, committed on Enter or blur. |
| `TextareaUploadField` | A textarea that can also be filled from a local file, with a size limit. |

The fields of the library (`TextField`, `TextareaField`, `NumberField`, `SelectField`, `ComboboxField`, `SwitchField` and the others) are available on `field` as well.

## legacy

The react-hook-form code of the forms that are not migrated yet lives in `../legacy/`, together with the guard hooks in `src/hooks/legacy/`. Do not import it from new code. A part with the same name exists in both places until its last legacy user is migrated, and then the legacy one is deleted. The pure helpers that both generations use (`labels-conversion`, `ref-id`, the section layout, `CancelBtn`) stay outside `legacy/`.

## Tests

There is no jsdom in this project, so fields and forms are covered by the e2e specs, and only pure functions have unit tests.
