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
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import type { z } from 'zod';

import { postRouteReq } from '@/apis/routes';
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
  RoutePostSchema,
  type RoutePostType,
} from '@/components/form-slice/FormPartRoute/schema';
import { produceRoute } from '@/components/form-slice/FormPartRoute/util';
import type { UpstreamFormValues } from '@/components/form-slice/FormPartUpstream/schema';
import {
  produceRmDisabledChecksOfNested,
  produceRmEmptyUpstreamFields,
  withUpstreamDefaults,
} from '@/components/form-slice/FormPartUpstream/util';
import { req } from '@/config/req';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import type { APISIXType } from '@/types/schema/apisix';
import { pipeProduce } from '@/utils/producer';

export type RouteFormValues = Omit<
  z.input<typeof RoutePostSchema>,
  'upstream'
> & { upstream?: UpstreamFormValues };

type Props = {
  /** Where to go once the route is added. */
  done: () => Promise<void>;
  defaultValues?: Partial<RoutePostType>;
  cancelLink: FormCancelBtnProps;
  /** Leaves out the service, which is the one given in `defaultValues`. */
  hideService?: boolean;
};

export const RouteAddForm = (props: Props) => {
  const { done, defaultValues, cancelLink, hideService } = props;
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const postRoute = useMutation({
    mutationFn: (d: RoutePostType) =>
      postRouteReq(
        req,
        pipeProduce(
          produceRmEmptyUpstreamFields,
          produceRoute
        )(d) as APISIXType['Route']
      ),
    async onSuccess() {
      toast.success(t('info.add.success', { name: t('routes.singular') }));
      bypass();
      await queryClient.invalidateQueries({ queryKey: ['routes'] });
      await done();
    },
  });

  const form = useAppForm({
    defaultValues: {
      status: 1,
      priority: 0,
      upstream: withUpstreamDefaults({
        __checksEnabled: false,
        __checksPassiveEnabled: false,
      }),
      ...defaultValues,
    } as RouteFormValues,
    validators: { onChange: RoutePostSchema },
    onSubmit: async ({ value }) => {
      await postRoute.mutateAsync(
        RoutePostSchema.parse(produceRmDisabledChecksOfNested(value))
      );
    },
  });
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
        <SaveError error={postRoute.error} />
        <FormPartRoute
          form={form}
          fields={routeFields}
          hideService={hideService}
        />
        <FormActions>
          <FormCancelBtn {...cancelLink} />
          <form.SubmitButton>{t('form.btn.add')}</form.SubmitButton>
        </FormActions>
      </form>
    </form.AppForm>
  );
};
