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
  Input,
  InputGroup,
  InputGroupAddon,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@api7/ui-components';
import {
  FormItem,
  type TextFieldProps,
  useFieldContext,
} from '@api7/ui-components/form';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { ArrowRight, TriangleAlert } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDebounce } from 'react-use';

import { toRefId } from '@/components/form/ref-id';
import {
  REFS,
  type ResourceRefTarget,
} from '@/components/form/resource-ref';
import { isNotFoundError } from '@/utils/error';

export type ResourceRefFieldProps = TextFieldProps & {
  resource: ResourceRefTarget;
};

/**
 * A text field that holds the id of another resource. Once the id resolves, a
 * link to that resource shows next to the input. An id that does not exist
 * shows a warning instead. The warning is only a hint, the value is still
 * accepted, because the resource may be created afterwards.
 */
export const ResourceRefField = ({
  resource,
  label,
  description,
  labelTooltip,
  optional,
  optionalLabel,
  moreInfoLabel,
  className,
  ...inputProps
}: ResourceRefFieldProps) => {
  const field = useFieldContext<string | number | undefined>();
  const { t } = useTranslation();

  // Without the debounce the field fires one query per keystroke, and all but
  // the last are guaranteed to answer 404.
  const typed = toRefId(field.state.value);
  const [id, setId] = useState(typed);
  useDebounce(() => setId(typed), 300, [typed]);

  const { to, getQueryOptions } = REFS[resource];
  const options = getQueryOptions(id);
  const { data, error } = useQuery({
    queryKey: options.queryKey,
    queryFn: options.queryFn,
    // The query client does not retry a 404, which is an answer and not a
    // failure, so the warning shows without delay.
    enabled: !!id,
  });
  const missingId = useId();

  const singular = t(`${resource}.singular`);
  const missing = t('form.ref.missing', { name: singular });
  const name = data?.value?.name;
  // `name` is user content. i18next escapes interpolated values by default,
  // which would show `R&amp;D` for `R&D`. React escapes the label itself.
  const viewLabel = name
    ? t('form.ref.viewNamed', {
        resource: singular,
        name,
        interpolation: { escapeValue: false },
      })
    : t('form.ref.view', { name: singular });

  const notFound = Boolean(id) && id === typed && isNotFoundError(error);

  const addon = (() => {
    if (!id || id !== typed) return null;
    if (notFound) {
      return (
        <InputGroupAddon>
          <Tooltip>
            <TooltipTrigger
              render={
                <span
                  role="img"
                  tabIndex={0}
                  aria-label={missing}
                  className="inline-flex text-warning-foreground"
                />
              }
            >
              <TriangleAlert aria-hidden="true" />
            </TooltipTrigger>
            <TooltipContent>{missing}</TooltipContent>
          </Tooltip>
        </InputGroupAddon>
      );
    }
    // In flight, or a failure that is not a 404: it is not known that the
    // reference is broken, so nothing says so. A refetch that fails after a
    // successful resolve keeps the cached data, so the link stays.
    if (!data) return null;
    return (
      <InputGroupAddon>
        <Tooltip>
          <TooltipTrigger
            render={
              <Link
                to={to}
                params={{ id }}
                aria-label={viewLabel}
                className="inline-flex"
              />
            }
          >
            <ArrowRight aria-hidden="true" />
          </TooltipTrigger>
          <TooltipContent>{viewLabel}</TooltipContent>
        </Tooltip>
      </InputGroupAddon>
    );
  })();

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
      <InputGroup>
        <Input
          {...inputProps}
          name={field.name}
          aria-describedby={notFound ? missingId : undefined}
          value={field.state.value === undefined ? '' : String(field.state.value)}
          onValueChange={(value) => field.handleChange(value)}
          onBlur={field.handleBlur}
        />
        {addon}
      </InputGroup>
      {notFound && (
        <span id={missingId} className="sr-only">
          {missing}
        </span>
      )}
    </FormItem>
  );
};
