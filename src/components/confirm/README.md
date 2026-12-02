# confirm

An imperative confirmation dialog built on `Dialog` from `@api7/ui-components`.

```tsx
import { confirm } from '@/components/confirm/store';

const ok = await confirm({
  title: t('info.delete.title', { name }),
  description: t('info.delete.content', { name }),
  confirmLabel: t('form.btn.delete'),
  cancelLabel: t('form.btn.cancel'),
  destructive: true,
});
if (ok) await remove();
```

## Things to know

- `ConfirmHost` must be mounted once. `UIProvider` (`src/components/UIProvider.tsx`) does it, so do not mount another one.
- The promise resolves `false` on cancel, Escape and an outside click, so callers never need a separate close handler.
- Only one confirmation is open at a time. Calling `confirm` while another is open resolves the earlier one as `false`.
- Write the title as the action and what it acts on, and the description as whole sentences that say what happens. The description may hold blocks, such as the list of what is deleted. An icon beside them follows `destructive`.
- `confirm` lives in `store.ts` and the component in `ConfirmHost.tsx` so that the fast-refresh lint rule (components-only files) stays satisfied.

## Toasts

Toasts use `toast` from `@api7/ui-components` directly, rendered by the `Toaster` in `UIProvider`. The library renders a toast as `role="dialog"` (`alertdialog` for errors), so each toast carries `data-testid="toast"` and e2e specs locate toasts with `getByTestId('toast')`. Pass `{ id }` to dedupe repeated toasts, as the request interceptor in `src/config/req.ts` does.
