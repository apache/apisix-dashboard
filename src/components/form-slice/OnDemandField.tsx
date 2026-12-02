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
import { Button } from '@api7/ui-components';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';

/**
 * A field with a large editor that few need. Without a value there is only its
 * name and a button that opens it. With one the editor is there, and it stays
 * while it is being emptied.
 */
export const OnDemandField = ({
  label,
  filled,
  disabled,
  children,
}: {
  label: string;
  filled: boolean;
  disabled?: boolean;
  children: ReactNode;
}) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(filled);
  if (filled && !open) setOpen(true);
  if (open) return children;
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm font-medium">{label}</span>
      <Button
        variant="outline"
        size="sm"
        disabled={disabled}
        aria-label={t('form.configureNamed', { name: label })}
        onClick={() => setOpen(true)}
      >
        {t('form.configure')}
      </Button>
    </div>
  );
};
