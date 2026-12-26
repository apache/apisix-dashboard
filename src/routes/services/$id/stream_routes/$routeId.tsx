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
import { StreamRoutesErrorComponent } from '@/components/page-slice/stream_routes/ErrorComponent';
import { StreamRouteEditDrawer } from '@/components/page-slice/stream_routes/StreamRouteDrawers';
import { resourceParams } from '@/utils/resource-params';

function RouteComponent() {
  const { id, routeId } = useParams({
    from: '/services/$id/stream_routes/$routeId',
  });
  const navigate = useNavigate();
  return (
    <StreamRouteEditDrawer
      id={routeId}
      hideService
      list={{ to: '/services/$id/stream_routes', params: { id } }}
      done={() =>
        navigate({
          to: '/services/$id/stream_routes',
          params: { id },
          search: true,
        })
      }
    />
  );
}

export const Route = createFileRoute('/services/$id/stream_routes/$routeId')({
  params: resourceParams('routeId'),
  component: RouteComponent,
  errorComponent: genDrawerErrorComponent({
    idParam: 'routeId',
    resource: 'streamRoutes',
    to: '/services/$id/stream_routes',
    // 400 = stream mode disabled on the gateway; that hint must survive.
    fallback: StreamRoutesErrorComponent,
  }),
});
