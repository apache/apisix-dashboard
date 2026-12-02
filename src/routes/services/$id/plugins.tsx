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
import { Skeleton } from '@api7/ui-components';
import { createFileRoute, useParams } from '@tanstack/react-router';
import { Suspense } from 'react';

import { ServicePlugins } from '@/components/page-slice/services/ServicePlugins';

function RouteComponent() {
  const { id } = useParams({ from: '/services/$id/plugins' });
  return (
    <Suspense fallback={<Skeleton className="h-60" />}>
      <ServicePlugins key={id} id={id} />
    </Suspense>
  );
}

export const Route = createFileRoute('/services/$id/plugins')({
  component: RouteComponent,
});
