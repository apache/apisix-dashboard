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
import {
  Button,
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from '@api7/ui-components';
import { isAxiosError } from 'axios';
import { isEmpty, isNil } from 'rambdax';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { PluginConfig } from '@/apis/plugins';
import { confirm } from '@/components/confirm/store';
import { JsonEditor } from '@/components/form/JsonEditor';

import type { PluginCardListProps } from './PluginCardList';
import { PluginDocsLink } from './PluginDocsLink';

export type { PluginConfig };
export type PluginEditorDrawerProps = Pick<PluginCardListProps, 'mode'> & {
  opened: boolean;
  onClose: () => void;
  /** Resolves `false` to keep the drawer open with the edits. */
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
  const [text, setText] = useState(() => toConfigStr(config));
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

  // A new config replaces the text, and closing the drawer drops the marker
  // error. Both are adjusted while rendering, when the prop differs from the
  // one that the state was last derived from.
  const [seenConfig, setSeenConfig] = useState(config);
  if (config !== seenConfig) {
    setSeenConfig(config);
    setText(toConfigStr(config));
    setSubmitError(null);
  }
  const [seenOpened, setSeenOpened] = useState(opened);
  if (opened !== seenOpened) {
    setSeenOpened(opened);
    if (!opened) setMarkerError(null);
  }

  const close = () => {
    onClose();
    setText(toConfigStr(config));
    setSubmitError(null);
    setMarkerError(null);
  };

  const handleClose = () => {
    if (text !== toConfigStr(config)) {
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
      if ((await onSave({ name, config: parsed })) === false) return;
    } catch (e) {
      // The axios interceptor owns the error toast. Keep the drawer open with
      // the edits intact so the save can be retried, and rethrow other errors
      // because they are real bugs.
      if (!isAxiosError(e)) throw e;
      return;
    }
    close();
  };

  const title =
    mode === 'add' ? t('form.plugins.addPlugin') : t('form.plugins.editPlugin');

  return (
    <Drawer
      open={opened}
      onOpenChange={(open, details) => {
        if (open) return;
        // Escape belongs to the editor (Monaco closes its own popups with
        // it), so it must not drop the edits. Everything else closes the
        // drawer, after a confirmation when there are edits.
        if (details.reason === 'escape-key') {
          details.cancel();
          return;
        }
        handleClose();
      }}
    >
      <DrawerContent size="md" closeLabel={t('a11y.close')}>
        <DrawerHeader>
          <DrawerTitle>{title}</DrawerTitle>
        </DrawerHeader>
        <DrawerBody className="flex flex-col">
          <div className="mb-2.5 flex items-center gap-2">
            <h3 className="m-0 text-lg font-bold">{name}</h3>
            <PluginDocsLink name={name} withLabel />
          </div>
          <JsonEditor
            value={text}
            onChange={(v) => {
              setText(v);
              setSubmitError(null);
            }}
            onValidate={setMarkerError}
            schema={schema}
            loading={!schema}
            fill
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
        </DrawerBody>
        <DrawerFooter>
          <Button variant="secondary" onClick={handleSave}>
            {mode === 'add' ? t('form.btn.add') : t('form.btn.save')}
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
};
