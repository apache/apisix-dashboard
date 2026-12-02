/**
 * Licensed to the Apache Software Foundation (ASF) under one or more
 * contributor license agreements.  See the NOTICE file distributed with
 * this work for additional information regarding copyright ownership.
 * The ASF licenses this file to You under the Apache License, Version 2.0
 * (the "License"); you may not use this file except in compliance with
 * the License.  You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */
import {
  fieldComponents,
  fieldContext,
  formComponents,
  formContext,
} from '@api7/ui-components/form';
import { createFormHook } from '@tanstack/react-form';

import { PluginsField } from '@/components/form-slice/FormItemPlugins/PluginsField';

import { JsonEditorField } from './fields/JsonEditorField';
import { JsonObjectField } from './fields/JsonObjectField';
import { LabelsField } from './fields/LabelsField';
import { NodesField } from './fields/NodesField';
import { OptionalNumberField } from './fields/NumberField';
import { PasswordField } from './fields/PasswordField';
import { ResourceRefField } from './fields/ResourceRefField';
import { StatusField } from './fields/StatusField';
import { TagsField } from './fields/TagsField';
import { TextareaUploadField } from './fields/TextareaUploadField';

/**
 * The form hook of the app: the fields of the component library plus the
 * fields that only this app needs. See README.md in this directory.
 */
export const { useAppForm, withForm, withFieldGroup } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: {
    ...fieldComponents,
    JsonEditorField,
    JsonObjectField,
    LabelsField,
    NodesField,
    NumberField: OptionalNumberField,
    PasswordField,
    PluginsField,
    ResourceRefField,
    StatusField,
    TagsField,
    TextareaUploadField,
  },
  formComponents,
});
