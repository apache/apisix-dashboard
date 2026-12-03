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
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { DeleteConfirmText } from '@/components/page/DeleteConfirmText';

import i18n from './i18n';

const NAME = 'a/b & <1>\'c\'</1>';

describe('values of the user in translations', () => {
  it('keeps them as typed, for React to escape once', () => {
    expect(i18n.t('table.actionsFor', { label: NAME })).toContain(NAME);
    expect(i18n.t('list.bulk.select', { name: NAME })).toContain(NAME);
  });

  it('shows them as text in a sentence with markup', () => {
    const html = renderToStaticMarkup(<DeleteConfirmText name={NAME} />);
    expect(html).toContain(
      renderToStaticMarkup(<strong className="mx-1 break-all">{NAME}</strong>)
    );
  });
});
