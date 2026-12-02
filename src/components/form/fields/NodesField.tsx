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
  Badge,
  Button,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsList,
  TabsTrigger,
} from '@api7/ui-components';
import {
  FormItem,
  type FormItemProps,
  useFieldContext,
} from '@api7/ui-components/form';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { NodeDialog } from '@/components/form/fields/NodeDialog';
import {
  groupNodes,
  toNodeList,
  type UpstreamNode,
} from '@/components/form-slice/FormPartUpstream/nodes-rows';
import { RowAction, RowActions } from '@/components/page/RowActions';
import type { APISIXType } from '@/types/schema/apisix';

export type NodesFieldProps = Omit<FormItemProps, 'layout'> & {
  readOnly?: boolean;
};

/**
 * The nodes of an upstream: a search by host and the button that adds one, a
 * tab for every priority, the highest first, and the nodes of that tab. A node
 * is added and changed in a dialog. The nodes of the object form are shown as
 * a list and stay as they are until the user changes one.
 */
export const NodesField = ({ readOnly, ...itemProps }: NodesFieldProps) => {
  const field = useFieldContext<
    APISIXType['UpstreamNodeListOrObj'] | undefined
  >();
  const { t } = useTranslation();
  const nodes = toNodeList(field.state.value);
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<number>();
  // The index of the node in the dialog, `null` for a new one.
  const [editing, setEditing] = useState<number | null>();

  const groups = groupNodes(nodes, search);
  const current = groups.find((g) => g.priority === tab) ?? groups[0];

  const close = () => {
    setEditing(undefined);
    field.handleBlur();
  };
  const save = (node: UpstreamNode) => {
    field.handleChange(
      typeof editing === 'number'
        ? nodes.map((n, i) => (i === editing ? node : n))
        : [...nodes, node]
    );
    setTab(node.priority ?? 0);
    setSearch('');
    close();
  };

  const titles = {
    host: t('form.upstreams.nodes.host.title'),
    port: t('form.upstreams.nodes.port.title'),
    weight: t('form.upstreams.nodes.weight.title'),
  };

  return (
    <FormItem {...itemProps}>
      <div className="flex w-full flex-col gap-3">
        <div className="flex justify-end gap-4">
          <Input
            type="search"
            aria-label={t('form.upstreams.nodes.search')}
            placeholder={t('form.upstreams.nodes.search')}
            value={search}
            onValueChange={setSearch}
            className="w-64"
          />
          {!readOnly && (
            <Button type="button" onClick={() => setEditing(null)}>
              <Plus aria-hidden="true" />
              {t('form.upstreams.nodes.add')}
            </Button>
          )}
        </div>
        {current && (
          <Tabs
            value={current.priority}
            onValueChange={(v) => setTab(v as number)}
          >
            <TabsList aria-label={t('form.upstreams.nodes.priorities')}>
              {groups.map((g) => (
                <TabsTrigger key={g.priority} value={g.priority}>
                  <span className="mr-1.5">
                    {t('form.upstreams.nodes.priorityTab', {
                      priority: g.priority,
                    })}
                  </span>
                  <Badge color={g === current ? 'blue' : 'gray'}>
                    {g.items.length}
                  </Badge>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        )}
        <Table className="table-fixed">
          <TableHeader>
            <TableRow>
              <TableHead className="w-2/5">{titles.host}</TableHead>
              <TableHead className="w-1/5">{titles.port}</TableHead>
              <TableHead className="w-1/5">{titles.weight}</TableHead>
              {!readOnly && (
                <TableHead>{t('form.upstreams.nodes.action.title')}</TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {!current && (
              <TableRow>
                <TableCell colSpan={readOnly ? 3 : 4}>{t('noData')}</TableCell>
              </TableRow>
            )}
            {current?.items.map(({ node, index }) => (
              <TableRow key={index}>
                <TableCell>
                  <span title={node.host} className="block truncate">
                    {node.host}
                  </span>
                </TableCell>
                <TableCell>{node.port ?? '-'}</TableCell>
                <TableCell>{node.weight}</TableCell>
                {!readOnly && (
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setEditing(index)}
                      >
                        {t('form.btn.edit')}
                      </Button>
                      <RowActions label={node.host}>
                        <RowAction
                          destructive
                          onClick={() =>
                            field.handleChange(
                              nodes.filter((_, i) => i !== index)
                            )
                          }
                        >
                          {t('form.btn.delete')}
                        </RowAction>
                      </RowActions>
                    </div>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {editing !== undefined && (
        <NodeDialog
          node={editing === null ? undefined : nodes[editing]}
          others={nodes.filter((_, i) => i !== editing)}
          onClose={close}
          onSave={save}
        />
      )}
    </FormItem>
  );
};
