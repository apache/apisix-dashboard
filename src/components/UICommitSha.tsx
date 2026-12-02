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
import { useClipboard } from '@api7/ui-components';
import { useTranslation } from 'react-i18next';

import { sha } from '~build/git';
import IconCommit from '~icons/tabler/git-commit';

const SHORT_SHA_LENGTH = 7;

/** The commit the UI was built from. A click copies the whole of it. */
export const UICommitSha = () => {
  const { t } = useTranslation();
  const { copy, status } = useClipboard();
  const name = `${t('settings.ui-commit-sha')}: ${sha}`;
  return (
    <button
      type="button"
      aria-label={name}
      title={name}
      onClick={() => void copy(sha)}
      className="inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs text-muted-foreground hover:bg-accent hover:text-accent-foreground"
    >
      <IconCommit aria-hidden focusable="false" />
      <span role="status">
        {status === 'copied' ? t('form.btn.copied') : sha.slice(0, SHORT_SHA_LENGTH)}
      </span>
    </button>
  );
};
