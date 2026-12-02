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
import { Button, Skeleton } from '@api7/ui-components';
import { Editor } from '@monaco-editor/react';
import { clsx } from 'clsx';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { jsonDefaults, monaco, setupMonacoEditor } from '@/utils/monaco';

setupMonacoEditor();

const options: monaco.editor.IStandaloneEditorConstructionOptions = {
  minimap: { enabled: false },
  contextmenu: false,
  lineNumbersMinChars: 3,
  renderLineHighlight: 'none',
  lineDecorationsWidth: 0,
  theme: 'vs-light',
  acceptSuggestionOnEnter: 'on',
  // Fit the width and height to the parent, see
  // https://github.com/Microsoft/monaco-editor/issues/543#issuecomment-321767059
  automaticLayout: true,
};

export type JsonEditorProps = {
  value: string;
  onChange: (value: string) => void;
  /** Called with the first Monaco marker message, or null when there is none. */
  onValidate?: (message: string | null) => void;
  readOnly?: boolean;
  /** JSON schema used for completion and diagnostics. */
  schema?: object;
  /** Shows the loading skeleton, for example while the schema is fetched. */
  loading?: boolean;
  height?: number | string;
  /** Takes the height that is left in a flex column, instead of `height`. */
  fill?: boolean;
  language?: string;
};

/**
 * A Monaco editor in JSON mode that does not know about any form library.
 * Wrap it in a field when it edits a form value.
 */
export const JsonEditor = (props: JsonEditorProps) => {
  const {
    value,
    onChange,
    onValidate,
    readOnly,
    schema,
    loading,
    height = 500,
    language,
    fill,
  } = props;
  const { t } = useTranslation();
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor>(null);
  const canFormat = !readOnly && (!language || language === 'json');

  useEffect(() => {
    jsonDefaults.setDiagnosticsOptions({
      validate: true,
      schemas: schema
        ? [{ uri: 'https://apisix.apache.org', fileMatch: ['*'], schema }]
        : [],
      trailingCommas: 'error',
      enableSchemaRequest: false,
    });
  }, [schema]);

  return (
    // a drag in the editor selects text, so it must not swipe a drawer away
    <div
      data-base-ui-swipe-ignore
      className={clsx('flex flex-col gap-2', fill && 'min-h-80 flex-1')}
    >
      {canFormat && (
        <Button
          type="button"
          variant="outline"
          className="self-end"
          disabled={loading}
          onClick={() =>
            void editorRef.current
              ?.getAction('editor.action.formatDocument')
              ?.run()
          }
        >
          {t('form.json.format')}
        </Button>
      )}
      <div className={clsx('relative', fill && 'min-h-0 flex-1')}>
        <div className={clsx(fill && 'absolute inset-0')}>
          {loading && (
            <Skeleton
              data-testid="editor-loading"
              className="absolute inset-0 z-[1] h-full w-full"
            />
          )}
          <Editor
            height={fill ? '100%' : height}
            wrapperProps={{
              className: clsx(
                'editor-wrapper',
                readOnly && 'editor-wrapper--disabled'
              ),
            }}
            value={value}
            onChange={(v) => onChange(v ?? '')}
            onValidate={(markers) =>
              onValidate?.(markers?.[0]?.message ?? null)
            }
            onMount={(editor) => {
              editorRef.current = editor;
              // Test seam for the Playwright Monaco helpers. Keyed on the Vite
              // mode, not NODE_ENV: the e2e image is a production build
              // (`vite build --mode test`), so it runs the same React that the
              // release ships.
              if (import.meta.env.DEV || import.meta.env.MODE === 'test') {
                window.__monacoEditor__ = editor;
              }
            }}
            loading={
              <Skeleton
                data-testid="editor-loading"
                className="h-full w-full"
              />
            }
            options={{ ...options, readOnly }}
            defaultLanguage="json"
            {...(language && { language })}
          />
        </div>
      </div>
    </div>
  );
};
