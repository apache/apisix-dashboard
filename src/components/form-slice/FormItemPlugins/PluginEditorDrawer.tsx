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
import { Drawer, Group, Title } from '@mantine/core';
import { isAxiosError } from 'axios';
import { isEmpty, isNil } from 'rambdax';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { PluginConfig } from '@/apis/plugins';
import { confirm } from '@/components/confirm/store';
import { JsonEditor } from '@/components/form/JsonEditor';

import type { PluginCardListProps } from './PluginCardList';
import { PluginDocsLink } from './PluginDocsLink';
import { redactByPaths } from './redact';

export type { PluginConfig };
export type PluginEditorDrawerProps = Pick<PluginCardListProps, 'mode'> & {
  opened: boolean;
  onClose: () => void;
  onSave: (props: PluginConfig) => void | Promise<unknown>;
  plugin: PluginConfig;
  schema?: object;
};

const toConfigStr = (p: object): string => {
  return !isEmpty(p) && !isNil(p) ? JSON.stringify(p, null, 2) : '{}';
};

/**
 * Edits the JSON config of one plugin. The text lives in the drawer until it
 * is saved, so closing the drawer drops it, after a confirmation when there
 * are edits.
 */
export const PluginEditorDrawer = (props: PluginEditorDrawerProps) => {
  const { opened, onSave, onClose, plugin, mode, schema } = props;
  const { name, config } = plugin;
  const { t } = useTranslation();
  // The gateway tells which fields are secret: `encrypt_fields` rides along
  // inside the schema object that the drawer already receives.
  const encryptFields = useMemo(
    () => (schema as { encrypt_fields?: string[] })?.encrypt_fields ?? [],
    [schema]
  );
  const [revealed, setRevealed] = useState(false);
  const redacted = useMemo(
    () => redactByPaths(config, encryptFields),
    [config, encryptFields]
  );
  // Only offer the toggle when redaction changed something: a control that
  // promises to reveal secrets on a plugin that has none lies about the data.
  const hasSecrets = toConfigStr(redacted as object) !== toConfigStr(config);
  const isView = mode === 'view';
  const displayConfig =
    isView && hasSecrets && !revealed ? (redacted as object) : config;

  const [text, setText] = useState(() => toConfigStr(displayConfig));
  const [markerError, setMarkerError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  // Text that is not JSON is reported while it is typed, so that the user sees
  // it before the save. The other errors come with the save.
  const parseError = useMemo(() => {
    try {
      JSON.parse(text);
      return null;
    } catch {
      return t('form.json.parseError');
    }
  }, [text, t]);
  const shownError = submitError ?? parseError;

  useEffect(() => {
    setText(toConfigStr(displayConfig));
    setSubmitError(null);
  }, [displayConfig]);

  // A reopened drawer must start redacted, otherwise one reveal leaks into
  // every later view.
  useEffect(() => {
    if (!opened) {
      setRevealed(false);
      setMarkerError(null);
    }
  }, [opened]);

  const close = () => {
    onClose();
    setText(toConfigStr(displayConfig));
    setSubmitError(null);
    setMarkerError(null);
  };

  const handleClose = () => {
    if (!isView && text !== toConfigStr(config)) {
      void confirm({
        title: t('info.unsaved.title'),
        description: t('info.unsaved.content'),
        confirmLabel: t('info.unsaved.confirm'),
        cancelLabel: t('form.btn.cancel'),
      }).then((ok) => {
        if (ok) close();
      });
    } else {
      close();
    }
  };

  const handleSave = async () => {
    let parsed: object;
    try {
      parsed = JSON.parse(text) as object;
    } catch {
      setSubmitError(t('form.json.parseError'));
      return;
    }
    if (markerError) {
      setSubmitError(markerError);
      return;
    }
    try {
      await onSave({ name, config: parsed });
    } catch (e) {
      // The axios interceptor owns the error toast. Keep the drawer open with
      // the edits intact so the save can be retried, and rethrow other errors
      // because they are real bugs.
      if (!isAxiosError(e)) throw e;
      return;
    }
    close();
  };

  return (
    <Drawer
      offset={0}
      radius="md"
      position="right"
      size="md"
      closeOnEscape={false}
      opened={opened}
      onClose={handleClose}
      closeButtonProps={{ 'aria-label': t('a11y.close') }}
      styles={{ body: { paddingTop: '18px' } }}
      {...(mode === 'add' && { title: t('form.plugins.addPlugin') })}
      {...(mode === 'edit' && { title: t('form.plugins.editPlugin') })}
      {...(isView && { title: t('form.plugins.viewPlugin') })}
    >
      <Group gap="xs" mb={10} align="center">
        <Title order={3}>{name}</Title>
        <PluginDocsLink name={name} withLabel />
      </Group>
      {isView && hasSecrets && (
        <Button
          className="mb-2"
          size="sm"
          variant="secondary"
          aria-pressed={revealed}
          onClick={() => setRevealed((v) => !v)}
        >
          {revealed
            ? t('form.plugins.hideSecrets')
            : t('form.plugins.showSecrets')}
        </Button>
      )}
      <JsonEditor
        value={text}
        onChange={(v) => {
          setText(v);
          setSubmitError(null);
        }}
        onValidate={setMarkerError}
        readOnly={isView}
        schema={schema}
        loading={!schema}
        height={500}
      />
      {shownError && (
        <p
          role="alert"
          data-testid="plugin-config-error"
          className="m-0 mt-1 text-sm text-destructive-text"
        >
          {shownError}
        </p>
      )}
      {!isView && (
        <Group justify="flex-end" mt={8}>
          <Button size="sm" variant="secondary" onClick={handleSave}>
            {mode === 'add' && t('form.btn.add')}
            {mode === 'edit' && t('form.btn.save')}
          </Button>
        </Group>
      )}
    </Drawer>
  );
};
