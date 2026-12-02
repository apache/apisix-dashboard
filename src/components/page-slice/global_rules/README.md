# Global rules

A card per plugin of a global rule. The standard form is one plugin per rule with the plugin name as the rule ID. The page writes new rules only in this form and shows any other data as it is.

## Parts

- `GlobalRuleCards.tsx`: the page and its actions.
- `useGlobalRules.ts`: all rules, read without paging, and the writes.
- `RuleDialogs.tsx`: picking a copy of a duplicated plugin, and deleting from a shared rule.
- `utils/global-rules.ts`: what is wrong with a rule and which writes an action needs. Pure functions with unit tests.

## What the gateway does

- From APISIX 3.15.0 on, the plugins of all rules run merged, in the order of their priority. A plugin that two rules have is not run at all, and a write that would make one is refused. The check is not atomic, and writes to etcd bypass it, so such data exists.
- Older versions run rule by rule, each copy of a plugin once. The page reads the version from the `Server` header, which can be hidden.
- The Admin API validates a rule as a whole. A rule with an unknown plugin cannot be written, so saving a neighbour drops that plugin after a confirmation. A rule with a plugin that another rule also has is refused until that is resolved.
- There is no transaction. An action of several writes can stop halfway, so a plan whose writes would be refused is rejected before the first one (`clash`).

## Rules for changes

- Read the rules again right before a write and change only the plugin of the card. Never write back the data a card was drawn with.
- Adding refuses a plugin that any rule has, and a plugin whose name another rule already uses as its ID.
- `onSave` of the editor drawer returns `false` to keep the drawer open.

## Tests

`e2e/tests/global_rules.cards.spec.ts` runs against the gateway. `e2e/tests/regression/global_rules.abnormal-data.spec.ts` answers the list itself and catches the writes, because the gateway of the e2e stack refuses to create such data.
