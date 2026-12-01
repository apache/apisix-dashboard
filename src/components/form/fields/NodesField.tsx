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
  Input,
  NumberField,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@api7/ui-components';
import { FormItem, type FormItemProps, useFieldContext } from '@api7/ui-components/form';
import { useStore } from '@tanstack/react-form';
import { nanoid } from 'nanoid';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
  newNode,
  setNodeCell,
  toNodeList,
  type UpstreamNode,
} from '@/components/form-slice/FormPartUpstream/nodes-rows';
import { APISIX, type APISIXType } from '@/types/schema/apisix';

export type NodesFieldProps = Omit<FormItemProps, 'layout'> & {
  readOnly?: boolean;
};

type Cell = 'host' | 'port' | 'weight' | 'priority';
const cells: Cell[] = ['host', 'port', 'weight', 'priority'];

const cellError = (node: UpstreamNode, cell: Cell) => {
  const result = APISIX.UpstreamNode.shape[cell].safeParse(node[cell]);
  return result.success ? undefined : result.error.issues[0].message;
};

/**
 * The nodes of an upstream as a table. Every keystroke goes to the form, so
 * a submit right after typing sees what is on the screen. A node without a
 * port keeps no port. The nodes of the object form are shown as a list and
 * stay as they are until the user changes one.
 */
export const NodesField = ({ readOnly, ...itemProps }: NodesFieldProps) => {
  const field = useFieldContext<
    APISIXType['UpstreamNodeListOrObj'] | undefined
  >();
  const { t } = useTranslation();
  const nodes = toNodeList(field.state.value);
  // Row keys that stay with a row when rows before it are removed. They are
  // not part of the value.
  const keys = useRef<string[]>([]);
  while (keys.current.length < nodes.length) keys.current.push(nanoid());
  keys.current.length = nodes.length;
  // The cells that the user has left, which show their errors from then on.
  const [visited, setVisited] = useState<Set<string>>(new Set());
  // After a refused submit every error shows, also the ones of cells that
  // the user has not been to.
  const submitted = useStore(field.form.store, (s) => s.submissionAttempts > 0);

  const update = (next: UpstreamNode[]) => field.handleChange(next);
  const setCell = (
    index: number,
    cell: Cell,
    value: string | number | undefined
  ) =>
    update(
      nodes.map((n, i) => (i === index ? setNodeCell(n, cell, value) : n))
    );
  const remove = (index: number) => {
    keys.current.splice(index, 1);
    update(nodes.filter((_, i) => i !== index));
  };
  const visit = (key: string, cell: Cell) => {
    setVisited((v) => new Set(v).add(`${key}:${cell}`));
    field.handleBlur();
  };

  const titles: Record<Cell, string> = {
    host: t('form.upstreams.nodes.host.title'),
    port: t('form.upstreams.nodes.port.title'),
    weight: t('form.upstreams.nodes.weight.title'),
    priority: t('form.upstreams.nodes.priority.title'),
  };

  return (
    <FormItem {...itemProps}>
      <Table>
        <TableHeader>
          <TableRow>
            {cells.map((c) => (
              <TableHead key={c}>{titles[c]}</TableHead>
            ))}
            {!readOnly && (
              <TableHead>{t('form.upstreams.nodes.action.title')}</TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {nodes.length === 0 && (
            <TableRow>
              <TableCell colSpan={cells.length + (readOnly ? 0 : 1)}>
                {t('noData')}
              </TableCell>
            </TableRow>
          )}
          {nodes.map((node, index) => {
            const key = keys.current[index];
            return (
              <TableRow key={key}>
                {cells.map((cell) => {
                  if (readOnly) {
                    return (
                      <TableCell key={cell}>
                        {String(node[cell] ?? '') || '-'}
                      </TableCell>
                    );
                  }
                  const error = submitted || visited.has(`${key}:${cell}`)
                    ? cellError(node, cell)
                    : undefined;
                  return (
                    <TableCell key={cell} className="align-top">
                      {cell === 'host' ? (
                        <Input
                          aria-label={titles[cell]}
                          aria-invalid={error ? true : undefined}
                          value={node.host}
                          onValueChange={(v) => setCell(index, cell, v)}
                          onBlur={() => visit(key, cell)}
                        />
                      ) : (
                        <NumberField
                          aria-label={titles[cell]}
                          aria-invalid={error ? true : undefined}
                          value={node[cell] ?? null}
                          format={{ maximumFractionDigits: 0, useGrouping: false }}
                          onValueChange={(v) =>
                            setCell(index, cell, v ?? undefined)
                          }
                          onBlur={() => visit(key, cell)}
                        />
                      )}
                      {error && (
                        <p
                          role="alert"
                          className="m-0 mt-1 text-sm text-destructive-text"
                        >
                          {error}
                        </p>
                      )}
                    </TableCell>
                  );
                })}
                {!readOnly && (
                  <TableCell className="align-top">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => remove(index)}
                    >
                      {t('form.btn.delete')}
                    </Button>
                  </TableCell>
                )}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      {!readOnly && (
        <Button
          type="button"
          variant="outline"
          className="mt-2 w-full"
          onClick={() => update([...nodes, newNode()])}
        >
          {t('form.upstreams.nodes.add')}
        </Button>
      )}
    </FormItem>
  );
};
