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
import { createFileRoute } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { FORM_COLUMN_WIDTH } from '@/components/form-slice/FormSection/width';
import { ContentCard } from '@/components/page/ContentCard';
import { StepHeader } from '@/components/page/ResourcePage';
import { MigrationWizard } from '@/components/page-slice/global_rules/migration/MigrationWizard';

function RouteComponent() {
  const { t } = useTranslation();
  return (
    <ContentCard>
      <div className="flex flex-col gap-6">
        <StepHeader
          resource="globalRules"
          back={{ to: '/global_rules' }}
          title={t('globalRules.migrate.title')}
        />
        <div className={`mx-auto w-full ${FORM_COLUMN_WIDTH}`}>
          <MigrationWizard />
        </div>
      </div>
    </ContentCard>
  );
}

export const Route = createFileRoute('/global_rules/migrate')({
  component: RouteComponent,
});
