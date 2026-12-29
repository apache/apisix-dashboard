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
export type DeleteTarget = {
  /** What the user knows the resource by. */
  name: string;
  api: string;
};

export type BulkDeleteResult = {
  deleted: string[];
  failed: { name: string; reason: string }[];
};

type RequestError = Error & {
  response?: { status?: number; data?: { error_msg?: string } };
};

/**
 * Deletes one resource after the other, since the Admin API takes one at a
 * time. A refusal does not stop the others.
 */
export const deleteEach = async (
  targets: readonly DeleteTarget[],
  remove: (api: string) => Promise<unknown>
) => {
  const result: BulkDeleteResult = { deleted: [], failed: [] };
  for (const { name, api } of targets) {
    try {
      await remove(api);
      result.deleted.push(name);
    } catch (error) {
      const { response, message } = error as RequestError;
      // someone else deleted it, which is what was asked for
      if (response?.status === 404) result.deleted.push(name);
      else {
        const reason = response?.data?.error_msg ?? message;
        result.failed.push({ name, reason });
      }
    }
  }
  return result;
};
