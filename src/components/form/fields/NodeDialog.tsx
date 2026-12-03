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
  Alert,
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  FieldError,
  FieldLabel,
  Input,
  NumberField,
} from '@api7/ui-components';
import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
  newNode,
  type NodeCell,
  nodeCellError,
  nodeCells,
  setNodeCell,
  type UpstreamNode,
} from '@/components/form-slice/FormPartUpstream/nodes-rows';

type NodeDialogProps = {
  /** The node that is changed. Without one a new node is added. */
  node?: UpstreamNode;
  /** The other nodes: the same host and port cannot be added twice. */
  others: UpstreamNode[];
  onClose: () => void;
  onSave: (node: UpstreamNode) => void;
};

const address = (node: UpstreamNode) =>
  [node.host, node.port].filter((v) => v !== undefined).join(':');

/** The form of one node of an upstream. */
export const NodeDialog = (props: NodeDialogProps) => {
  const { node, others, onClose, onSave } = props;
  const { t } = useTranslation();
  const [draft, setDraft] = useState<UpstreamNode>(() => node ?? newNode());
  const [attempted, setAttempted] = useState(false);
  const repeated = others.some((n) => address(n) === address(draft));
  const title = t(
    node ? 'form.upstreams.nodes.edit' : 'form.upstreams.nodes.add'
  );

  const submit = (event: FormEvent) => {
    event.preventDefault();
    // The dialog is in a portal, but a React event goes up the tree of
    // components: without this the form around the nodes would be submitted.
    event.stopPropagation();
    setAttempted(true);
    if (repeated || nodeCells.some((c) => nodeCellError(draft, c))) return;
    onSave(draft);
  };

  const row = (cell: NodeCell) => {
    const label = t(`form.upstreams.nodes.${cell}.title`);
    const error = attempted ? nodeCellError(draft, cell) : undefined;
    const set = (value: string | number | undefined) =>
      setDraft((d) => setNodeCell(d, cell, value));
    return (
      <Field invalid={Boolean(error)}>
        <FieldLabel>{label}</FieldLabel>
        {cell === 'host' ? (
          <Input aria-label={label} value={draft.host} onValueChange={set} />
        ) : (
          <NumberField
            aria-label={label}
            value={draft[cell] ?? null}
            format={{ maximumFractionDigits: 0, useGrouping: false }}
            onValueChange={(v) => set(v ?? undefined)}
          />
        )}
        <FieldError match={Boolean(error)}>{error}</FieldError>
      </Field>
    );
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <form noValidate onSubmit={submit}>
          <DialogBody className="flex flex-col gap-4">
            {attempted && repeated && (
              <Alert variant="destructive">
                {t('form.upstreams.nodes.repeated', {
                  node: address(draft),
                  interpolation: { escapeValue: false },
                })}
              </Alert>
            )}
            {row('priority')}
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">{row('host')}</div>
              <div className="w-40">{row('port')}</div>
            </div>
            {row('weight')}
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {t('form.btn.cancel')}
            </Button>
            <Button type="submit">
              {t(node ? 'form.btn.save' : 'form.btn.add')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
