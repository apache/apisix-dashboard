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
import { resourcePom } from './resource';

const pom = resourcePom({
  singular: 'Secret',
  plural: 'Secrets',
  list: '/secrets',
  add: '/secrets/add',
  detail: '/secrets/$manager/$id',
  // the manager and the id, which end the address that the form is sent to
  addedIds: (_value, url) =>
    new URL(url).pathname.split('/').slice(-2).map(decodeURIComponent),
});

export const secretsPom = {
  ...pom,
  getSecretNavBtn: pom.getNavBtn,
  getAddSecretBtn: pom.getAddEntryBtn,
};
