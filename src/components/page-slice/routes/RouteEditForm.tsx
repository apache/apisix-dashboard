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
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import type { z } from 'zod';

import { getRouteQueryOptions } from '@/apis/hooks';
import { putRouteReq } from '@/apis/routes';
import { useAppForm } from '@/components/form';
import {
  FormActions,
  FormCancelBtn,
  type FormCancelBtnProps,
} from '@/components/form/FormActions';
import { SaveError } from '@/components/form/SaveError';
import { FormPartRoute } from '@/components/form-slice/FormPartRoute';
import { routeFields } from '@/components/form-slice/FormPartRoute/fields';
import {
  RoutePutSchema,
  type RoutePutType,
} from '@/components/form-slice/FormPartRoute/schema';
import {
  produceRoute,
  produceSingleToLists,
  produceVarsToForm,
} from '@/components/form-slice/FormPartRoute/util';
import type { UpstreamFormValues } from '@/components/form-slice/FormPartUpstream/schema';
import {
  produceRmDisabledChecksOfNested,
  produceRmEmptyUpstreamFields,
  toNestedUpstreamForm,
} from '@/components/form-slice/FormPartUpstream/util';
import { req } from '@/config/req';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { type APISIXType } from '@/types/schema/apisix';
import { pipeProduce } from '@/utils/producer';

type RouteDetailValues = Omit<z.input<typeof RoutePutSchema>, 'upstream'> & {
  upstream?: UpstreamFormValues;
};

// A stored route is loaded without defaults, so that saving it without a change
// sends back what was stored, apart from single values that become lists.
const toFormValues = (route: APISIXType['Route']) =>
  produceVarsToForm(
    produceSingleToLists(toNestedUpstreamForm(route)) as unknown as Parameters<
      typeof produceVarsToForm
    >[0]
  ) as unknown as RouteDetailValues;

type Props = {
  id: string;
  /** The list that the route is edited over. */
  list: FormCancelBtnProps;
  done: () => Promise<void>;
  /** Leaves out the service, which stays as it is. */
  hideService?: boolean;
};

export const RouteEditForm = (props: Props) => {
  const { id, list, done, hideService } = props;
  const { t } = useTranslation();

  const queryClient = useQueryClient();

  const routeQuery = useSuspenseQuery(getRouteQueryOptions(id));
  const { data: routeData, refetch } = routeQuery;

  const putRoute = useMutation({
    mutationFn: (d: RoutePutType) =>
      putRouteReq(
        req,
        pipeProduce(
          produceRmEmptyUpstreamFields,
          produceRoute
        )(d) as APISIXType['Route']
      ),
    async onSuccess() {
      toast.success(t('info.edit.success', { name: t('routes.singular') }));
      bypass();
      await queryClient.invalidateQueries({ queryKey: ['routes'] });
      await refetch();
      await done();
    },
  });

  const form = useAppForm({
    defaultValues: toFormValues(routeData.value),
    validators: { onChange: RoutePutSchema },
    onSubmit: async ({ value }) => {
      await putRoute.mutateAsync(
        RoutePutSchema.parse(produceRmDisabledChecksOfNested(value))
      );
    },
  });

  // Saved data becomes the reference the unsaved changes guard compares to.
  useEffect(() => {
    form.reset(toFormValues(routeData.value));
  }, [routeData, form]);

  const { bypass } = useUnsavedChangesGuard(form);

  return (
    <form.AppForm>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void form.handleSubmit();
        }}
      >
        <SaveError error={putRoute.error} />
        <FormPartRoute
          form={form}
          fields={routeFields}
          hideService={hideService}
        />
        <FormActions>
          <FormCancelBtn {...list} />
          <form.SubmitButton>{t('form.btn.save')}</form.SubmitButton>
        </FormActions>
      </form>
    </form.AppForm>
  );
};
