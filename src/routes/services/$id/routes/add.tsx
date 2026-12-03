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

import { RouteAddDrawer } from '@/components/page-slice/routes/RouteDrawers';

function RouteComponent() {
  const { id } = useParams({ from: '/services/$id/routes/add' });
  const navigate = useNavigate();
  return (
    <RouteAddDrawer
      serviceId={id}
      list={{ to: '/services/$id/routes', params: { id } }}
      close={() =>
        navigate({ to: '/services/$id/routes', params: { id }, search: true })
      }
    />
  );
}

export const Route = createFileRoute('/services/$id/routes/add')({
  component: RouteComponent,
});
