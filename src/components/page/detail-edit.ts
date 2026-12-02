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
import { createContext, useContext } from 'react';

type DetailEdit = [readOnly: boolean, setReadOnly: (v: boolean) => void];

export const DetailEditContext = createContext<DetailEdit | null>(null);

/**
 * Whether the resource of the frame is read-only. The frame holds it, because
 * its menu starts the editing from any of the tabs.
 */
export const useDetailEdit = () => {
  const edit = useContext(DetailEditContext);
  if (!edit) throw new Error('useDetailEdit needs a ParentResourceFrame');
  return edit;
};
