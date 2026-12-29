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
  useNavigate,
  useParams,
} from '@tanstack/react-router';

import { getConsumerQueryOptions } from '@/apis/hooks';
import { EditDrawer } from '@/components/page/ResourceDrawer';
import { ConsumerEditForm } from '@/components/page-slice/consumers/ConsumerEditForm';
import { CredentialList } from '@/components/page-slice/consumers/CredentialList';
import { API_CONSUMERS } from '@/config/constant';

function RouteComponent() {
  const { username } = useParams({ from: '/consumers/$username/edit' });
  const navigate = useNavigate();
  const { data } = useQuery(getConsumerQueryOptions(username));
  const list = {
    to: '/consumers/$username/credentials',
    params: { username },
  } as const;
  return (
    <>
      <CredentialList username={username} />
      <EditDrawer
        resource="consumers"
        id={username}
        name={username}
        record={data?.value}
        list={list}
        deleteApi={`${API_CONSUMERS}/${username}`}
      >
        <ConsumerEditForm
          key={username}
          username={username}
          list={list}
          done={() => navigate({ ...list, search: true })}
        />
      </EditDrawer>
    </>
  );
}

export const Route = createFileRoute('/consumers/$username/edit')({
  component: RouteComponent,
});
