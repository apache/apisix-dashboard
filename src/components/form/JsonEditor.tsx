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
import { Skeleton } from '@mantine/core';
import { Editor } from '@monaco-editor/react';
import { clsx } from 'clsx';
import { useEffect } from 'react';

import { monaco, setupMonacoEditor } from '@/utils/monaco';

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
  } = props;

  useEffect(() => {
    monaco.json.jsonDefaults.setDiagnosticsOptions({
      validate: true,
      schemas: schema
        ? [{ uri: 'https://apisix.apache.org', fileMatch: ['*'], schema }]
        : [],
      trailingCommas: 'error',
      enableSchemaRequest: false,
    });
  }, [schema]);

  return (
    <div id="#editor-wrapper" style={{ position: 'relative' }}>
      {loading && (
        <Skeleton
          style={{ position: 'absolute', zIndex: 1, top: 0, left: 0 }}
          data-testid="editor-loading"
          visible
          height="100%"
          width="100%"
        />
      )}
      <Editor
        height={height}
        wrapperProps={{
          className: clsx(
            'editor-wrapper',
            readOnly && 'editor-wrapper--disabled'
          ),
        }}
        value={value}
        onChange={(v) => onChange(v ?? '')}
        onValidate={(markers) => onValidate?.(markers?.[0]?.message ?? null)}
        onMount={(editor) => {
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
            visible
            height="100%"
            width="100%"
          />
        }
        options={{ ...options, readOnly }}
        defaultLanguage="json"
        {...(language && { language })}
      />
    </div>
  );
};
