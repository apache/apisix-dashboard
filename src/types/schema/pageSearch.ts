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
/** The query parameters of a list request of the Admin API. */
export type PageSearchType = {
  page?: number;
  page_size?: number;
  /** A regular expression. */
  name?: string;
  /** A regular expression. */
  uri?: string;
  /** The key of a label. */
  label?: string;
  /** Exact values, of routes and stream routes only. */
  filter?: { service_id?: string; upstream_id?: string };
};
