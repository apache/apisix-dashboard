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
import { t } from 'i18next';
import { type RefinementCtx } from 'zod';
import { init } from 'zod-empty';

// ref: https://github.com/colinhacks/zod/issues/61#issuecomment-1741983149
export const zOneOf =
  <
    A,
    K1 extends Extract<keyof A, string>,
    K2 extends Extract<keyof A, string>,
  >(
    key1: K1,
    key2: K2
  ): ((arg: A, ctx: RefinementCtx) => void) =>
  (arg, ctx) => {
    // "filled" must treat empty strings like missing values: form inputs
    // produce '' rather than undefined when cleared.
    // NOTE: object values (including {} and zod-empty defaults) always
    // count as filled — for an object/string pair, clear the object side
    // to undefined before validation.
    const isFilled = (v: unknown) => v !== undefined && v !== null && v !== '';
    // valid state: exactly one of the two keys is filled
    if (isFilled(arg[key1]) !== isFilled(arg[key2])) {
      return;
    }
    [key1, key2].forEach((key) => {
      ctx.addIssue({
        path: [key],
        code: 'custom',
        message: t('form.validation.eitherOr', {
          first: String(key1),
          second: String(key2),
        }),
      });
    });
  };

export const zGetDefault = init;
