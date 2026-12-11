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
  Badge,
  type BadgeProps,
  Button,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  Input,
  LabeledField,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from '@api7/ui-components';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { getRouteQueryOptions } from '@/apis/hooks';
import IconClose from '~icons/tabler/x';

import { type LiveResult, sendLive } from './sendLive';
import {
  deriveFromRoute,
  HTTP_METHODS,
  METHODS_WITH_BODY,
  type TestHeader,
  type TestRequest,
  toCurl,
} from './util';

const GATEWAY_URL_KEY = 'test-request:gatewayUrl';

const statusColor = (status: number): BadgeProps['color'] => {
  if (status < 300) return 'green';
  if (status < 500) return 'yellow';
  return 'red';
};

const prettyBody = (body: string) => {
  try {
    return JSON.stringify(JSON.parse(body), null, 2);
  } catch {
    return body;
  }
};

type Props = { opened: boolean; onClose: () => void; id: string };

export const RouteTestDrawer = (props: Props) => {
  const { opened, onClose, id } = props;
  const { t } = useTranslation();
  const routeQuery = useQuery({ ...getRouteQueryOptions(id), enabled: opened });
  const route = routeQuery.data?.value;

  const [gatewayUrl, setGatewayUrl] = useState(
    () => localStorage.getItem(GATEWAY_URL_KEY) ?? ''
  );
  const [req, setReq] = useState<TestRequest | null>(null);
  const [result, setResult] = useState<LiveResult | null>(null);
  const [sending, setSending] = useState(false);
  const [headersOpen, setHeadersOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const sendTokenRef = useRef(0);

  // Re-derive prefill whenever the drawer opens for a (freshly loaded) route.
  // The reset has to invalidate a send that is in flight, which is a ref, so it
  // stays in an effect.
  useEffect(() => {
    if (opened && route) {
      sendTokenRef.current++;
      /* eslint-disable react-hooks/set-state-in-effect */
      setSending(false);
      setReq(deriveFromRoute(route));
      setResult(null);
      /* eslint-enable react-hooks/set-state-in-effect */
    }
  }, [opened, route]);

  useEffect(() => {
    localStorage.setItem(GATEWAY_URL_KEY, gatewayUrl);
  }, [gatewayUrl]);

  const curl = useMemo(
    () => (req ? toCurl(req, gatewayUrl) : ''),
    [req, gatewayUrl]
  );

  const methodOptions = useMemo(() => {
    const declared = route?.methods ?? [];
    return (declared.length > 0 ? declared : HTTP_METHODS).map((m) => ({
      value: m,
      label: m,
    }));
  }, [route]);

  const patch = (next: Partial<TestRequest>) =>
    setReq((prev) => (prev ? { ...prev, ...next } : prev));

  const setHeader = (i: number, next: Partial<TestHeader>) =>
    setReq((prev) =>
      prev
        ? {
            ...prev,
            headers: prev.headers.map((h, idx) =>
              idx === i ? { ...h, ...next } : h
            ),
          }
        : prev
    );

  const canSend = gatewayUrl.trim() !== '' && !!req;
  const showBody = !!req && METHODS_WITH_BODY.has(req.method);
  const showWildcardHint = !!req && req.path.includes('*');

  const onSend = async () => {
    if (!req) return;
    const token = ++sendTokenRef.current;
    setSending(true);
    setResult(null);
    const r = await sendLive(req, gatewayUrl);
    if (sendTokenRef.current !== token) return; // a newer send or a reset superseded this one
    setResult(r);
    setSending(false);
  };

  const preClass =
    'm-0 overflow-auto whitespace-pre rounded-md bg-muted p-3 text-sm';

  return (
    <Drawer open={opened} onOpenChange={(open) => !open && onClose()}>
      <DrawerContent size="lg" closeLabel={t('form.btn.cancel')}>
        <DrawerHeader>
          <DrawerTitle>{t('test.title')}</DrawerTitle>
        </DrawerHeader>
        <DrawerBody>
          {req && (
            <div className="flex flex-col gap-3">
              <LabeledField label={t('test.gatewayUrl')}>
                <Input
                  placeholder={t('test.gatewayUrlPlaceholder')}
                  value={gatewayUrl}
                  onValueChange={(value) => setGatewayUrl(value)}
                />
              </LabeledField>

              <div className="grid grid-cols-2 items-start gap-3">
                <LabeledField label={t('test.method')}>
                  <Select
                    value={req.method}
                    onValueChange={(v) => v && patch({ method: v as string })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {methodOptions.map((o) => (
                        <SelectItem key={o.value} value={o.value}>
                          {o.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </LabeledField>
                <LabeledField
                  label={t('test.path')}
                  {...(showWildcardHint && {
                    description: t('test.wildcardHint'),
                  })}
                >
                  <Input
                    value={req.path}
                    onValueChange={(value) => patch({ path: value })}
                  />
                </LabeledField>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-sm font-medium">{t('test.headers')}</span>
                  <Button
                    variant="secondary"
                    onClick={() =>
                      patch({
                        headers: [...req.headers, { name: '', value: '' }],
                      })
                    }
                  >
                    {t('test.addHeader')}
                  </Button>
                </div>
                <div className="flex flex-col gap-1.5">
                  {req.headers.map((h, i) => (
                    <div key={i} className="flex items-center gap-1.5">
                      <Input
                        aria-label={t('test.headerName', { index: i })}
                        placeholder={t('test.headerNamePlaceholder')}
                        value={h.name}
                        onValueChange={(value) => setHeader(i, { name: value })}
                      />
                      <Input
                        aria-label={t('test.headerValue', { index: i })}
                        placeholder={t('test.headerValuePlaceholder')}
                        value={h.value}
                        onValueChange={(value) =>
                          setHeader(i, { value: value })
                        }
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={t('test.removeHeader')}
                        onClick={() =>
                          patch({
                            headers: req.headers.filter((_, idx) => idx !== i),
                          })
                        }
                      >
                        <IconClose aria-hidden focusable="false" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>

              {showBody && (
                <LabeledField label={t('test.body')}>
                  <Textarea
                    rows={3}
                    value={req.body}
                    onValueChange={(value) => patch({ body: value })}
                  />
                </LabeledField>
              )}

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-sm font-medium">{t('test.curl')}</span>
                  <Button
                    variant="secondary"
                    onClick={async () => {
                      await navigator.clipboard.writeText(curl);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }}
                  >
                    {copied ? t('test.copied') : t('test.copy')}
                  </Button>
                </div>
                <pre className={preClass}>{curl}</pre>
              </div>

              {result && (
                <div>
                  <p className="m-0 mb-1 text-sm font-medium">
                    {t('test.response')}
                  </p>
                  {result.ok ? (
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center gap-2">
                        <Badge color={statusColor(result.status)}>
                          {result.status} {result.statusText}
                        </Badge>
                        <span className="text-sm text-muted-foreground">
                          {/* eslint-disable-next-line i18next/no-literal-string -- "ms" is a universal unit symbol, not translatable copy */}
                          {result.durationMs} ms
                        </span>
                      </div>
                      {result.headers.length > 0 && (
                        <Collapsible
                          open={headersOpen}
                          onOpenChange={setHeadersOpen}
                        >
                          <CollapsibleTrigger
                            render={<Button variant="ghost" />}
                          >
                            {t('test.responseHeaders')}
                          </CollapsibleTrigger>
                          <CollapsibleContent>
                            <pre className={preClass}>
                              {result.headers
                                .map(([k, v]) => `${k}: ${v}`)
                                .join('\n')}
                            </pre>
                          </CollapsibleContent>
                        </Collapsible>
                      )}
                      <pre className={`${preClass} max-h-[300px]`}>
                        {prettyBody(result.body)}
                      </pre>
                    </div>
                  ) : (
                    <Alert variant="warning">{t('test.blocked')}</Alert>
                  )}
                </div>
              )}
            </div>
          )}
        </DrawerBody>
        <DrawerFooter>
          <Button
            onClick={onSend}
            disabled={!canSend || sending}
            {...(!canSend && { title: t('test.gatewayUrlRequired') })}
          >
            {t('test.send')}
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
};
