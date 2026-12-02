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
import { toast } from '@api7/ui-components';
import { useMutation } from '@tanstack/react-query';
import {
  createFileRoute,
  useRouter as useReactRouter,
} from '@tanstack/react-router';
import { nanoid } from 'nanoid';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { z } from 'zod';

import { putGlobalRuleReq } from '@/apis/global_rules';
import { useAppForm } from '@/components/form';
import { FormActions, FormCancelBtn } from '@/components/form/FormActions';
import { FormTOCBox } from '@/components/form-slice/FormSection';
import { FormSectionGeneral } from '@/components/form-slice/FormSectionGeneral';
import { FormSectionPlugins } from '@/components/form-slice/FormSectionPlugins';
import { ContentCard } from '@/components/page/ContentCard';
import { StepHeader } from '@/components/page/ResourcePage';
import { req } from '@/config/req';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import type { APISIXType } from '@/types/schema/apisix';
import { APISIX } from '@/types/schema/apisix';

type GlobalRuleFormValues = z.input<typeof APISIX.GlobalRulePut>;

const GlobalRuleAddForm = () => {
  const { t } = useTranslation();
  const router = useReactRouter();
  const [id] = useState(() => nanoid());

  const form = useAppForm({
    defaultValues: { plugins: {}, id } as GlobalRuleFormValues,
    validators: { onChange: APISIX.GlobalRulePut },
    onSubmit: async ({ value }) => {
      await putGlobalRule.mutateAsync(APISIX.GlobalRulePut.parse(value));
    },
  });
  const { bypass } = useUnsavedChangesGuard(form);

  const putGlobalRule = useMutation({
    mutationFn: (d: APISIXType['GlobalRulePut']) => putGlobalRuleReq(req, d),
    async onSuccess(res) {
      toast.success(
        t('info.add.success', { name: t('globalRules.singular') }),
        {
          id: 'add-global_rule',
        }
      );
      bypass();
      await router.navigate({
        to: '/global_rules/detail/$id',
        params: { id: res.data.value.id },
      });
    },
  });

  return (
    <form.AppForm>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void form.handleSubmit();
        }}
      >
        <FormSectionGeneral form={form} fields={{ id: 'id' }} />
        <FormSectionPlugins form={form} fields={{ plugins: 'plugins' }} />
        <FormActions>
          <form.SubmitButton>{t('form.btn.add')}</form.SubmitButton>
          <FormCancelBtn to="/global_rules" />
        </FormActions>
      </form>
    </form.AppForm>
  );
};

function RouteComponent() {
  const { t } = useTranslation();
  return (
    <ContentCard>
      <StepHeader
        resource="globalRules"
        back={{ to: '/global_rules' }}
        title={t('info.add.title', { name: t('globalRules.singular') })}
      />
      <FormTOCBox>
        <GlobalRuleAddForm />
      </FormTOCBox>
    </ContentCard>
  );
}

export const Route = createFileRoute('/global_rules/add')({
  component: RouteComponent,
});
