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
import type { z } from 'zod';

import type { UpstreamFormValues } from '@/components/form-slice/FormPartUpstream/schema';
import {
  produceRmDisabledChecksOfNested,
  produceRmEmptyUpstreamFields,
  toNestedUpstreamForm,
} from '@/components/form-slice/FormPartUpstream/util';
import { APISIX, type APISIXType } from '@/types/schema/apisix';
import { produceRmUpstreamWhenHas } from '@/utils/form-producer';
import { mergePatch } from '@/utils/merge-patch';
import { pipeProduce } from '@/utils/producer';

export type ServiceFormValues = Omit<
  z.input<typeof APISIX.Service>,
  'upstream'
> & { upstream?: UpstreamFormValues };

/** A stored service as the form holds it. */
export const toServiceValues = (service: APISIXType['Service']) =>
  toNestedUpstreamForm(service) as ServiceFormValues;

/** What the values of the form are as a service. */
export const parseServiceValues = (values: ServiceFormValues) =>
  APISIX.Service.parse(produceRmDisabledChecksOfNested(values));

/** What is sent to store a service. */
export const toServiceRequest = (service: APISIXType['Service']) =>
  pipeProduce(
    produceRmUpstreamWhenHas('upstream_id'),
    produceRmEmptyUpstreamFields
  )(service) as APISIXType['Service'];

const toStored = (values: ServiceFormValues) =>
  toServiceRequest(parseServiceValues(values));

/**
 * The PATCH that makes a stored service what the form holds. Both sides go
 * through the same steps, so that only what was changed in the form is sent.
 */
export const toServicePatch = (
  stored: APISIXType['Service'],
  values: ServiceFormValues
) => {
  const writable = (service: APISIXType['Service']) => {
    const rest: Record<string, unknown> = { ...service };
    delete rest.id;
    delete rest.create_time;
    delete rest.update_time;
    return rest;
  };
  return mergePatch(
    writable(toStored(toServiceValues(stored))),
    writable(toStored(values))
  );
};
