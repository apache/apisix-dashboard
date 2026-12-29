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
import { Separator } from '@api7/ui-components';
import { useTranslation } from 'react-i18next';

/** The "or" between two alternative ways to fill the same thing. */
export const FormOrDivider = () => {
  const { t } = useTranslation();
  return (
    <div className="my-2 flex items-center gap-3 text-sm text-muted-foreground">
      <Separator className="flex-1" aria-hidden="true" />
      {t('or')}
      <Separator className="flex-1" aria-hidden="true" />
    </div>
  );
};
