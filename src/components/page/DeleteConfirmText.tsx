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
import { Trans } from 'react-i18next';

/**
 * One locale-owned sentence with the name in a bold slot. `Trans` reads the
 * sentence as markup, so the name is escaped for it and unescaped on screen.
 */
export const DeleteConfirmText = ({ name }: { name: string }) => (
  <Trans
    i18nKey="info.delete.confirm"
    values={{ name }}
    tOptions={{ interpolation: { escapeValue: true } }}
    shouldUnescape={true}
    components={[<strong key="target" className="mx-1 break-all" />]}
  />
);
