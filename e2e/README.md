<!--
#
# Licensed to the Apache Software Foundation (ASF) under one or more
# contributor license agreements.  See the NOTICE file distributed with
# this work for additional information regarding copyright ownership.
# The ASF licenses this file to You under the Apache License, Version 2.0
# (the "License"); you may not use this file except in compliance with
# the License.  You may obtain a copy of the License at
#
#     http://www.apache.org/licenses/LICENSE-2.0
#
# Unless required by applicable law or agreed to in writing, software
# distributed under the License is distributed on an "AS IS" BASIS,
# WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
# See the License for the specific language governing permissions and
# limitations under the License.
#
-->

# End to end tests

Specs are in `tests/`, page objects in `pom/` and helpers of the UI in `utils/ui/`.

## A spec says what, a page object says how

A change of how the screens are put together must be made in the page objects and helpers, not in specs. So a spec does not write down an address, the name of a control that belongs to the layout, a dialog of a resource, or the steps between two screens. When a spec needs one that no helper has, add it to the helper.

`pom/resource.ts` makes the page object of every resource that is listed, added and edited, including the credentials of a consumer and the routes and stream routes below a service. The first ids of a nested one are those of its parents. Consumers and services also have a page that shows them, with the editing screen elsewhere: their configuration names it as `home`, and `openFromList`, `startDelete` and `expectId` go through it.

`submitAdd` opens what was added, and `save` opens the saved resource again, so a spec that is about where the screen itself goes, or about what the list has cached, presses `getAddBtn` or `getSaveBtn` instead.

| A spec needs to | It calls |
| --- | --- |
| open a list, an add screen or a stored resource | `toIndex`, `toAdd`, `toDetail` |
| open the add screen or a row from the list | `getAddEntryBtn`, `openFromList` |
| know which screen is shown, or its address | `isIndexPage`, `isAddPage`, `isDetailPage`, `expectDetailUrl`, `expectListUrl`, `detailPath`, `idFromUrl`, `expectId` |
| go to the upstream or the plugins of a service | `toUpstreamTab`, `toPluginsTab` and `saveTab`, or `openRoutesTab` and `openStreamRoutesTab` of `servicesPom` |
| switch on a section, choose the upstream source, open the advanced settings or an editor kept behind a button | `uiEnableSection`, `uiChooseUpstreamSource`, `uiOpenAdvanced`, `uiOpenOnDemand` of `pom/form.ts` |
| fill or check labels, chip lists, nodes or a reference to another resource | `utils/ui/labels.ts`, `tags.ts`, `upstreams-form.ts`, `ref.ts` |
| add, edit, save or cancel | `getAddBtn`, `submitAdd`, `startEdit`, `getSaveBtn`, `save`, `cancel` |
| delete | `deleteFromList`, `deleteFromDetail`, or `startDelete` with `getDeleteDialog` and `confirmDelete` |

`pom/plugins.ts` has the plugin picker and the plugin editor. Fields are found by their labels, which the UI keeps stable. Steps that fill or check a group of fields are in `utils/ui/`.

ESLint refuses the address of a stored resource with a single id in a spec or a helper.

A drawer is modal and covers the navigation, so a spec that leaves a form through the sidebar uses a form that has a page of its own.

## Running

The suite shares one gateway, so run it with `--workers=1`, as CI does. `stream_routes.show-disabled-error` restarts the default compose project.
