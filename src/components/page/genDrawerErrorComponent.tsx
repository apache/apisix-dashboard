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
import type { ErrorComponentProps } from '@tanstack/react-router';
import { useNavigate, useParams } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import {
  type DetailErrorComponentOptions,
  genDetailErrorComponent,
} from '@/components/page/DetailNotFound';
import { FormDrawer } from '@/components/page/FormDrawer';

/** The error of a resource that is edited in a drawer, shown in the drawer. */
export const genDrawerErrorComponent = (
  options: DetailErrorComponentOptions
) => {
  const Panel = genDetailErrorComponent(options);
  const DrawerError = (props: ErrorComponentProps) => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const params = useParams({ strict: false });
    return (
      <FormDrawer
        title={t(`${options.resource}.singular`)}
        onClose={() => void navigate({ to: options.to, params, search: true })}
      >
        <div className="py-4">
          <Panel {...props} />
        </div>
      </FormDrawer>
    );
  };
  return DrawerError;
};
