# Global rules

A card per plugin of a global rule. The standard form is one plugin per rule with the plugin name as the rule ID. The page writes new rules only in this form and shows any other data as it is.

## Parts

- `GlobalRuleCards.tsx`: the page and its actions.
- `useGlobalRules.ts`: all rules, read without paging, and the writes.
- `RuleDialogs.tsx`: picking a copy of a duplicated plugin, and deleting from a shared rule.
- `utils/global-rules.ts`: what is wrong with a rule and which writes an action needs. Pure functions with unit tests.
- `migration/` and `utils/global-rules-migration.ts`: the wizard at `/global_rules/migrate`, its plan and its runner.

## What the gateway does

- From APISIX 3.15.0 on, the plugins of all rules run merged, in the order of their priority. A plugin that two rules have is not run at all, and a write that would make one is refused. The check is not atomic, and writes to etcd bypass it, so such data exists.
- Older versions run rule by rule, each copy of a plugin once. The page reads the version from the `Server` header, which can be hidden.
- The Admin API validates a rule as a whole. A rule with an unknown plugin cannot be written, so saving a neighbour drops that plugin after a confirmation. A rule with a plugin that another rule also has is refused until that is resolved.
- There is no transaction. An action of several writes can stop halfway, so a plan whose writes would be refused is rejected before the first one (`clash`).

## Rules for changes

- Read the rules again right before a write and change only the plugin of the card. Never write back the data a card was drawn with.
- Adding refuses a plugin that any rule has, and a plugin whose name another rule already uses as its ID.
- `onSave` of the editor drawer returns `false` to keep the drawer open.

## Migration

The wizard brings all rules to the standard form. Its first step lists per rule the change (`ruleOutcomes`) apart from what the user has to decide. It is offered only when the gateway is known to be 3.15.0 or later, because splitting rules changes the order of plugins on older versions.

- **A plan is a list of single writes**, each with the rule before and after it. The runner reads the rules before every write and stops when a rule is something else. Only the first write of a resumed record may be done already.
- **Nothing is removed that may not come back.** Before the first removal each source rule is written unchanged (`precheck`), so a config the gateway no longer accepts stops the run. A refusal for a duplicate passes, since the gateway checks configs first. A rule with unknown plugins cannot be checked this way.
- **A moved plugin is off for a moment.** It is removed first and created right after, since the gateway refuses it in two rules. When no removal is accepted, for example two rules that block each other, the whole rule is deleted and its plugins are created again.
- **On a failure the plugins that are out are put back** into the rules they came from (`putBack`). The step that was running counts as possibly done, because an answer can be lost. A plugin is out while no rule has its config; if another rule holds the same plugin with another config, it cannot be put back, and the record is kept and names it. Success is judged from a final read, never from the writes.
- **Progress is kept in local storage** under `global_rules:migration` while a migration is unfinished. It holds plugin configs, secrets included, so it is removed once nothing is left out. The record does not identify the gateway: resuming needs 3.15.0 and rules that fit the record (`fits`), and both resuming and restoring ask first.
- **Leaving the page during a run asks first.** The run goes on, and the page shows only that until it ends. Two browser tabs running migrations are not guarded against.
- **What is deleted for good is said three times**: at the choice that causes it, and with its config in the preview and before the start, where it has to be confirmed (`deletions`).
- **Nothing is chosen for the user.** Which copy of a duplicate is kept has no default, and a rule with unknown plugins is left unless the user drops them. `planMigration` throws on a missing or impossible choice.
- The planner has an exhaustive test over small sets of rules, which runs every plan against the refusals of the gateway. Keep it passing when the order of writes changes.

## Tests

`e2e/tests/global_rules.cards.spec.ts` and `e2e/tests/global_rules.migration.spec.ts` run against the gateway. `e2e/tests/regression/global_rules.abnormal-data.spec.ts` answers the list itself and catches the writes, because the gateway of the e2e stack refuses to create such data.
