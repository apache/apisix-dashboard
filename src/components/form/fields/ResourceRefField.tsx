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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
} from '@api7/ui-components';
import {
  FormItem,
  type FormItemProps,
  useFieldContext,
} from '@api7/ui-components/form';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { ExternalLink, RefreshCw } from 'lucide-react';
import { type UIEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { toRefId } from '@/components/form/ref-id';
import {
  describeRef,
  REFS,
  type RefValue,
  type ResourceRefTarget,
} from '@/components/form/resource-ref';
import { isNotFoundError } from '@/utils/error';

const PAGE_SIZE = 20;
/** How close to the end of the list the next page is asked for. */
const NEAR_END = 40;

export type ResourceRefFieldProps = Omit<
  FormItemProps,
  'layout' | 'children'
> & {
  resource: ResourceRefTarget;
  placeholder?: string;
  disabled?: boolean;
  /** Names a field that has no label of its own. */
  'aria-label'?: string;
};

const Choice = ({ value }: { value: RefValue }) => {
  const { title, detail } = describeRef(value);
  return (
    <span className="flex min-w-0 flex-col">
      <span className="truncate">{title}</span>
      {detail && (
        <span className="truncate text-xs text-muted-foreground">{detail}</span>
      )}
    </span>
  );
};

/**
 * Chooses another resource by its id. The list is read a page at a time as it
 * is scrolled. Below it are a link that adds one in a new tab, so that a half
 * filled form stays as it is, and a button that reads the list again. A stored
 * id is kept and shown even when it is on no page that was read, or when
 * nothing has that id.
 */
export const ResourceRefField = ({
  resource,
  placeholder,
  disabled,
  'aria-label': ariaLabel,
  ...itemProps
}: ResourceRefFieldProps) => {
  const field = useFieldContext<string | number | undefined>();
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const id = toRefId(field.state.value);
  const { add, getListQueryOptions, getQueryOptions } = REFS[resource];

  const choices = useInfiniteQuery({
    queryKey: [
      ...getListQueryOptions({ page: 1, page_size: PAGE_SIZE }).queryKey,
      'choices',
    ],
    queryFn: ({ pageParam }) =>
      getListQueryOptions({ page: pageParam, page_size: PAGE_SIZE }).queryFn(),
    initialPageParam: 1,
    getNextPageParam: (last, pages) =>
      pages.length * PAGE_SIZE < last.total ? pages.length + 1 : undefined,
    enabled: open,
  });
  const values = choices.data?.pages.flatMap((p) => p.list.map((v) => v.value));

  const detail = getQueryOptions(id);
  const chosen = useQuery({
    queryKey: detail.queryKey,
    queryFn: detail.queryFn,
    enabled: !!id,
  });
  const current = values?.find((v) => v.id === id) ?? chosen.data?.value;
  const missing = Boolean(id) && isNotFoundError(chosen.error);

  const onScroll = (e: UIEvent<HTMLElement>) => {
    const list = e.target as HTMLElement;
    const left = list.scrollHeight - list.scrollTop - list.clientHeight;
    if (left < NEAR_END && choices.hasNextPage && !choices.isFetching) {
      void choices.fetchNextPage();
    }
  };

  const singular = t(`${resource}.singular`);

  return (
    <FormItem {...itemProps}>
      <Select
        clearable
        open={open}
        onOpenChange={setOpen}
        disabled={disabled}
        value={id || null}
        onValueChange={(v) => field.handleChange((v as string) ?? undefined)}
      >
        <SelectTrigger
          aria-label={
            ariaLabel ??
            (typeof itemProps.label === 'string' ? itemProps.label : undefined)
          }
          onBlur={field.handleBlur}
        >
          <SelectValue placeholder={placeholder ?? t('form.ref.select')}>
            {id ? (current ? describeRef(current).title : id) : undefined}
          </SelectValue>
        </SelectTrigger>
        <SelectContent onScrollCapture={onScroll}>
          {values?.map((value) => (
            <SelectItem key={value.id} value={value.id}>
              <Choice value={value} />
            </SelectItem>
          ))}
          {values?.length === 0 && (
            <div className="px-4 py-2 text-sm text-muted-foreground">
              {t('noData')}
            </div>
          )}
          {choices.isFetching && (
            <div className="flex justify-center py-2">
              <Spinner />
            </div>
          )}
        </SelectContent>
      </Select>
      <div className="mt-1.5 flex items-center gap-3 text-sm">
        <Link
          to={add}
          target="_blank"
          className="inline-flex items-center gap-1 text-primary-text hover:underline"
        >
          {t('form.ref.create', { name: singular })}
          <ExternalLink className="size-3.5" aria-hidden="true" />
        </Link>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={disabled || choices.isRefetching}
          aria-label={t('form.ref.refreshNamed', {
            name: singular,
            interpolation: { escapeValue: false },
          })}
          onClick={() => {
            if (open || values) void choices.refetch();
            if (id) void chosen.refetch();
          }}
        >
          <RefreshCw
            className={
              choices.isRefetching || chosen.isRefetching
                ? 'size-3.5 animate-spin'
                : 'size-3.5'
            }
            aria-hidden="true"
          />
          {t('form.ref.refresh')}
        </Button>
      </div>
      {missing && (
        <p className="m-0 mt-1 text-sm text-warning-foreground">
          {t('form.ref.missing', { name: singular })}
        </p>
      )}
    </FormItem>
  );
};
