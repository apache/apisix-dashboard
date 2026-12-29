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
import { t } from 'i18next';
import { z } from 'zod';

// The Admin API refuses an empty key or value.
const Labels = z.record(z.string().min(1), z.string().min(1));

const Expr = z.array(z.unknown());

const Status = z.union([z.literal(0), z.literal(1)]);

// `name` is optional via `.partial()` below — but a user who deliberately
// types whitespace into the Name field expects either visible feedback or
// the value to be discarded. Accepting `"   "` produces resources that show
// up blank in list columns and are essentially impossible to identify.
const NonBlankName = z
  .string()
  .refine((s) => s.length === 0 || s.trim().length > 0, {
    error: () => t('form.validation.blankName'),
  });

const Basic = z
  .object({
    name: NonBlankName,
    desc: z.string(),
    labels: Labels,
    status: Status.optional(),
  })
  .partial();

const RefId = z
  .union([z.string(), z.number().int().min(1)])
  .transform((id) => String(id));

const ID = z.object({
  id: RefId,
});

const Timestamp = z.object({
  create_time: z.number(),
  update_time: z.number(),
});

const Info = ID.extend(Timestamp.shape);

const HttpMethod = z.union([
  z.literal('GET'),
  z.literal('POST'),
  z.literal('PUT'),
  z.literal('DELETE'),
  z.literal('PATCH'),
  z.literal('HEAD'),
  z.literal('OPTIONS'),
  z.literal('CONNECT'),
  z.literal('TRACE'),
  z.literal('PURGE'),
]);

export const APISIXCommon = {
  Basic,
  Labels,
  Expr,
  ID,
  RefId,
  Timestamp,
  Info,
  HttpMethod,
  Status,
};
