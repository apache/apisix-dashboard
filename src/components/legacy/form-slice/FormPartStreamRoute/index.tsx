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
import { useFormContext } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import type { StreamRoutePostType } from '@/components/form-slice/FormPartStreamRoute/schema';
import { FormSection } from '@/components/form-slice/FormSection';
import { FormItemJsonInput } from '@/components/legacy/form/JsonInput';
import { FormItemNumberInput } from '@/components/legacy/form/NumberInput';
import { FormItemTextInput } from '@/components/legacy/form/TextInput';

import { FormPartBasic } from '../FormPartBasic';
import {
  FormSectionPlugins,
  FormSectionService,
  FormSectionUpstream,
} from '../FormPartRoute';

const FormSectionStreamRouteBasic = () => {
  const { t } = useTranslation();
  const { control } = useFormContext<StreamRoutePostType>();

  return (
    <FormSection legend={t('form.streamRoutes.server')}>
      <FormItemTextInput
        control={control}
        name="server_addr"
        label={t('form.streamRoutes.serverAddr')}
      />
      <FormItemNumberInput
        control={control}
        name="server_port"
        label={t('form.streamRoutes.serverPort')}
        allowDecimal={false}
      />
      <FormItemTextInput
        control={control}
        name="remote_addr"
        label={t('form.streamRoutes.remoteAddr')}
      />
      <FormItemTextInput
        control={control}
        name="sni"
        label={t('form.streamRoutes.sni')}
      />
    </FormSection>
  );
};

const FormSectionStreamRouteProtocol = () => {
  const { t } = useTranslation();
  const { control } = useFormContext<StreamRoutePostType>();

  return (
    <FormSection legend={t('form.streamRoutes.protocol.title')}>
      <FormItemTextInput
        control={control}
        name="protocol.name"
        label={t('form.streamRoutes.protocol.name')}
      />
      <FormItemTextInput
        control={control}
        name="protocol.superior_id"
        label={t('form.streamRoutes.protocol.superiorId')}
      />
      <FormItemJsonInput
        control={control}
        name="protocol.conf"
        label={t('form.streamRoutes.protocol.conf')}
        toObject
      />
      <FormItemJsonInput
        control={control}
        name="protocol.logger"
        label={t('form.streamRoutes.protocol.logger')}
        toObject
        objValue={[]}
      />
    </FormSection>
  );
};

export const FormPartStreamRoute = () => {
  return (
    <>
      <FormPartBasic />
      <FormSectionStreamRouteBasic />
      <FormSectionService />
      <FormSectionUpstream />
      <FormSectionPlugins showConfigId={false} />
      <FormSectionStreamRouteProtocol />
    </>
  );
};
