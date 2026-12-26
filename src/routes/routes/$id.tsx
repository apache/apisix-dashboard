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
  createFileRoute,
  useNavigate,
  useParams,
} from '@tanstack/react-router';

import { genDrawerErrorComponent } from '@/components/page/genDrawerErrorComponent';
import { RouteEditDrawer } from '@/components/page-slice/routes/RouteDrawers';
import { resourceParams } from '@/utils/resource-params';

function RouteComponent() {
  const { id } = useParams({ from: '/routes/$id' });
  const navigate = useNavigate();
  return (
    <RouteEditDrawer
      id={id}
      list={{ to: '/routes' }}
      close={() => navigate({ to: '/routes', search: true })}
    />
  );
}

export const Route = createFileRoute('/routes/$id')({
  params: resourceParams('id'),
  component: RouteComponent,
  errorComponent: genDrawerErrorComponent({
    idParam: 'id',
    resource: 'routes',
    to: '/routes',
  }),
});
