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
import type { PropsWithChildren } from 'react';

import { FORM_ROWS } from './rows';

/**
 * Show the read-only state of every control inside, with a native disabled
 * fieldset. Disabling the controls one by one would drop their values from
 * the form submission, a fieldset does not.
 */
export const FormDisabledScope = ({
  disabled,
  children,
}: PropsWithChildren<{ disabled: boolean }>) => (
  <fieldset
    disabled={disabled}
    className={`m-0 min-w-0 border-0 p-0 ${FORM_ROWS}`}
  >
    {children}
  </fieldset>
);
