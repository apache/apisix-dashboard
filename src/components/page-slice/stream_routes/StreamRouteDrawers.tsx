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

import { getStreamRouteQueryOptions } from '@/apis/hooks';
import type { FormCancelBtnProps } from '@/components/form/FormActions';
import { AddDrawer, EditDrawer } from '@/components/page/ResourceDrawer';
import { API_STREAM_ROUTES } from '@/config/constant';

import { StreamRouteAddForm } from './StreamRouteAddForm';
import { StreamRouteEditForm } from './StreamRouteEditForm';

type DrawerProps = {
  list: FormCancelBtnProps;
  /** Goes back to the list. */
  done: () => Promise<void>;
};

export const StreamRouteAddDrawer = ({
  list,
  done,
  serviceId,
}: DrawerProps & { serviceId?: string }) => (
  <AddDrawer resource="streamRoutes" list={list}>
    <StreamRouteAddForm
      done={done}
      cancelLink={list}
      hideService={!!serviceId}
      defaultValues={serviceId ? { service_id: serviceId } : undefined}
    />
  </AddDrawer>
);

export const StreamRouteEditDrawer = ({
  id,
  list,
  done,
  hideService,
}: DrawerProps & { id: string; hideService?: boolean }) => {
  const { data } = useQuery(getStreamRouteQueryOptions(id));
  return (
    <EditDrawer
      resource="streamRoutes"
      id={id}
      record={data?.value}
      list={list}
      deleteApi={`${API_STREAM_ROUTES}/${id}`}
    >
      <StreamRouteEditForm
        key={id}
        id={id}
        list={list}
        done={done}
        hideService={hideService}
      />
    </EditDrawer>
  );
};
