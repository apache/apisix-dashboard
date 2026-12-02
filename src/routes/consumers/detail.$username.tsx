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
import { useQuery } from '@tanstack/react-query';
import {
  createFileRoute,
  Outlet,
  useNavigate,
  useParams,
} from '@tanstack/react-router';

import { getConsumerQueryOptions } from '@/apis/hooks';
import { ParentResourceFrame } from '@/components/page/ParentResourceFrame';
import { DetailCredentialsTabs } from '@/components/page-slice/consumers/DetailCredentialsTabs';
import { API_CONSUMERS } from '@/config/constant';
import { isNotFoundError } from '@/utils/error';

function RouteComponent() {
  const { username } = useParams({ from: '/consumers/detail/$username' });
  const navigate = useNavigate();
  const { data, error } = useQuery(getConsumerQueryOptions(username));

  return (
    <ParentResourceFrame
      key={username}
      resource="consumers"
      id={username}
      record={data?.value}
      missing={isNotFoundError(error)}
      name={username}
      back={{ to: '/consumers' }}
      home={{ to: '/consumers/detail/$username', params: { username } }}
      tabRouteIds={[
        '/consumers/detail/$username/',
        '/consumers/detail/$username/credentials/',
      ]}
      tabs={<DetailCredentialsTabs />}
      deleteApi={`${API_CONSUMERS}/${username}`}
      onDeleted={() => navigate({ to: '/consumers' })}
    >
      <Outlet />
    </ParentResourceFrame>
  );
}

export const Route = createFileRoute('/consumers/detail/$username')({
  component: RouteComponent,
});
