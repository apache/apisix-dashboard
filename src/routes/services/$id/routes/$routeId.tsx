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
  const { id, routeId } = useParams({ from: '/services/$id/routes/$routeId' });
  const navigate = useNavigate();
  return (
    <RouteEditDrawer
      id={routeId}
      hideService
      list={{ to: '/services/$id/routes', params: { id } }}
      close={() =>
        navigate({ to: '/services/$id/routes', params: { id }, search: true })
      }
    />
  );
}

export const Route = createFileRoute('/services/$id/routes/$routeId')({
  params: resourceParams('routeId'),
  component: RouteComponent,
  errorComponent: genDrawerErrorComponent({
    idParam: 'routeId',
    resource: 'routes',
    to: '/services/$id/routes',
  }),
});
