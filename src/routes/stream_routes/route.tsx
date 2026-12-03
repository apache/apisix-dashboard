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
import { createFileRoute, Outlet, useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { ContentCard } from '@/components/page/ContentCard';
import { TableLink } from '@/components/page/TableLink';
import { StreamRoutesErrorComponent } from '@/components/page-slice/stream_routes/ErrorComponent';
import { StreamRouteList } from '@/components/page-slice/stream_routes/StreamRouteList';

function RouteComponent() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <>
      <ContentCard
        title={t('sources.streamRoutes')}
        description={t('sourceDescriptions.streamRoutes')}
      >
        <StreamRouteList
          routeKey="/stream_routes/"
          onEdit={(id) =>
            void navigate({
              to: '/stream_routes/$id',
              params: { id },
              search: true,
            })
          }
          DetailLink={({ record, text }) => (
            <TableLink
              to="/stream_routes/$id"
              params={{ id: record.value.id }}
              search={true}
              title={text}
            >
              {text}
            </TableLink>
          )}
        />
      </ContentCard>
      <Outlet />
    </>
  );
}

export const Route = createFileRoute('/stream_routes')({
  component: RouteComponent,
  errorComponent: StreamRoutesErrorComponent,
});
