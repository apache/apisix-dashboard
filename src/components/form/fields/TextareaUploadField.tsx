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
import { Button, Textarea } from '@api7/ui-components';
import {
  FormItem,
  type TextareaFieldProps,
  useFieldContext,
} from '@api7/ui-components/form';
import { Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

export type TextareaUploadFieldProps = TextareaFieldProps & {
  acceptFileTypes?: string;
  uploadButtonText?: string;
  /** In bytes, 10 MB by default. */
  maxFileSize?: number;
  onFileLoaded?: (content: string, fileName: string) => void;
  allowUpload?: boolean;
};

/**
 * A textarea whose content can also be filled from a local text file. A file
 * that is too large or cannot be read shows an error and leaves the value
 * untouched.
 */
export const TextareaUploadField = ({
  label,
  description,
  labelTooltip,
  optional,
  optionalLabel,
  moreInfoLabel,
  className,
  acceptFileTypes = '',
  uploadButtonText = '',
  maxFileSize = 10 * 1024 * 1024,
  onFileLoaded,
  allowUpload = true,
  ...textareaProps
}: TextareaUploadFieldProps) => {
  const field = useFieldContext<string | undefined>();
  const { t } = useTranslation();
  const [fileError, setFileError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    // Allow picking the same file again after an error.
    event.target.value = '';

    if (file.size > maxFileSize) {
      const size = Math.round(maxFileSize / 1024 / 1024);
      setFileError(`${t('form.upload.fileOverSize')} ${size}MB`);
      return;
    }

    setFileError(null);
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      field.handleChange(content);
      onFileLoaded?.(content, file.name);
    };
    reader.onerror = (e) => {
      setFileError(`${t('form.upload.readError')} ${e.target?.error}`);
    };
    reader.readAsText(file);
  };

  return (
    <FormItem
      label={label}
      description={description}
      labelTooltip={labelTooltip}
      optional={optional}
      optionalLabel={optionalLabel}
      moreInfoLabel={moreInfoLabel}
      className={className}
    >
      <Textarea
        {...textareaProps}
        name={field.name}
        value={field.state.value ?? ''}
        onValueChange={(value) => field.handleChange(value)}
        onBlur={field.handleBlur}
      />
      {allowUpload && (
        <div className="mt-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload aria-hidden="true" />
            {uploadButtonText || t('form.btn.upload')}
          </Button>
          <input
            type="file"
            accept={acceptFileTypes}
            className="hidden"
            ref={fileInputRef}
            onChange={handleFileChange}
          />
        </div>
      )}
      {fileError && (
        <p role="alert" className="m-0 mt-1 text-sm text-destructive-text">
          {fileError}
        </p>
      )}
    </FormItem>
  );
};
