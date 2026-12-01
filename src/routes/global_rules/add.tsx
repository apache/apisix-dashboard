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
import { zodResolver } from '@hookform/resolvers/zod';
import { Group } from '@mantine/core';
import { useMutation } from '@tanstack/react-query';
import {
  createFileRoute,
  useRouter as useReactRouter,
} from '@tanstack/react-router';
import { nanoid } from 'nanoid';
import { useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { putGlobalRuleReq } from '@/apis/global_rules';
import { FormTOCBox } from '@/components/form-slice/FormSection';
import { FormCancelBtn, FormSubmitBtn } from '@/components/legacy/form/Btn';
import { FormPartGlobalRules } from '@/components/legacy/form-slice/FormPartGlobalRules';
import { FormSectionGeneral } from '@/components/legacy/form-slice/FormSectionGeneral';
import PageHeader from '@/components/page/PageHeader';
import { req } from '@/config/req';
import { useUnsavedChangesGuard } from '@/hooks/legacy/useUnsavedChangesGuard';
import type { APISIXType } from '@/types/schema/apisix';
import { APISIX } from '@/types/schema/apisix';

const GlobalRuleAddForm = () => {
  const { t } = useTranslation();
  const router = useReactRouter();
  const [id] = useState(() => nanoid());

  const form = useForm({
    resolver: zodResolver(APISIX.GlobalRulePut),
    shouldUnregister: true,
    shouldFocusError: true,
    defaultValues: {
      plugins: {},
      id,
    },
    mode: 'onChange',
  });
  const { bypass } = useUnsavedChangesGuard(form);

  const putGlobalRule = useMutation({
    mutationFn: (d: APISIXType['GlobalRulePut']) => putGlobalRuleReq(req, d),
    async onSuccess(res) {
      toast.success(t('info.add.success', { name: t('globalRules.singular') }), {
        id: 'add-global_rule',
      });
      bypass();
      await router.navigate({
        to: '/global_rules/detail/$id',
        params: { id: res.data.value.id },
      });
    },
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit((d) => putGlobalRule.mutateAsync(d))}>
        <FormSectionGeneral />
        <FormPartGlobalRules />
        <Group>
          <FormSubmitBtn>{t('form.btn.add')}</FormSubmitBtn>
          <FormCancelBtn to="/global_rules" />
        </Group>
      </form>
    </FormProvider>
  );
};

function RouteComponent() {
  const { t } = useTranslation();
  return (
    <>
      <PageHeader
        title={t('info.add.title', { name: t('globalRules.singular') })}
      />
      <FormTOCBox>
        <GlobalRuleAddForm />
      </FormTOCBox>
    </>
  );
}

export const Route = createFileRoute('/global_rules/add')({
  component: RouteComponent,
});
