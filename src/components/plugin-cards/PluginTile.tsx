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
  Switch,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@api7/ui-components';
import { useTranslation } from 'react-i18next';

import { PluginDocsLink } from '@/components/form-slice/FormItemPlugins/PluginDocsLink';
import IconWarning from '~icons/tabler/alert-triangle';

import { pluginDescription, pluginIcon } from './assets';

export type TileAction = {
  label: string;
  onClick: () => void;
  destructive?: boolean;
};

export type TileStatus = {
  text: string;
  tone: 'danger' | 'warning' | 'muted';
  /** Sentences that the tooltip adds to the text. */
  details?: string[];
};

const TONES = {
  danger: 'text-destructive-text',
  warning: 'text-warning',
  muted: 'text-muted-foreground',
};

export type PluginTileProps = {
  /** A card without a plugin stands for an empty global rule. */
  plugin?: string;
  title?: string;
  ruleId?: string;
  /** What is special about this card, in one line under the title. */
  status?: TileStatus;
  /** What to say when the plugin has no description. */
  noDescription?: string;
  toggle?: { checked: boolean; disabled?: boolean; onToggle: () => void };
  actions: TileAction[];
};

const StatusLine = ({ text, tone, details = [] }: TileStatus) => (
  <Tooltip>
    <TooltipTrigger
      render={
        <button
          type="button"
          className={`flex max-w-full cursor-default items-center gap-1 border-0 bg-transparent p-0 text-xs leading-4 ${TONES[tone]}`}
        />
      }
    >
      {tone !== 'muted' && (
        <IconWarning aria-hidden="true" className="shrink-0" />
      )}
      <span className="truncate">{text}</span>
    </TooltipTrigger>
    <TooltipContent className="flex max-w-xs flex-col gap-1">
      {[text, ...details].map((line) => (
        <span key={line}>{line}</span>
      ))}
    </TooltipContent>
  </Tooltip>
);

/**
 * One plugin as a card: what it is, whether it is on and what can be done.
 * Every card has the same parts at the same places, so that all are as high.
 */
export const PluginTile = (props: PluginTileProps) => {
  const { plugin, ruleId, status, toggle, actions } = props;
  const { t, i18n } = useTranslation();
  const title = props.title ?? plugin ?? '';
  const description = plugin && pluginDescription(plugin, i18n.language);

  return (
    <li
      className="flex flex-col rounded-container border border-border bg-card"
      data-testid={`plugin-${plugin ?? ''}`}
      data-rule={ruleId}
    >
      <div className="flex flex-1 flex-col gap-2 p-3">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            data-slot="plugin-icon"
            className="size-10 shrink-0 rounded-md border border-border bg-white bg-contain bg-center bg-no-repeat bg-origin-content p-1"
            style={{ backgroundImage: `url("${pluginIcon(plugin ?? '')}")` }}
          />
          <div className="flex min-w-0 flex-1 flex-col">
            <h3
              className="m-0 truncate text-base leading-6 font-semibold"
              title={title}
            >
              {title}
            </h3>
            {status && <StatusLine {...status} />}
          </div>
          {plugin && (
            <span className="flex h-6 items-center">
              <PluginDocsLink name={plugin} />
            </span>
          )}
          {toggle && (
            <Switch
              className="mt-0.5"
              aria-label={t('pluginCards.enable', { name: title })}
              checked={toggle.checked}
              disabled={toggle.disabled}
              onCheckedChange={toggle.onToggle}
            />
          )}
        </div>
        <p
          className={`m-0 line-clamp-2 min-h-[2lh] text-sm text-muted-foreground ${description ? '' : 'italic'}`}
          title={description || undefined}
        >
          {description ||
            (props.noDescription ?? t('pluginCards.noDescription'))}
        </p>
      </div>
      {actions.length > 0 && (
        <div className="flex divide-x divide-border border-t border-border">
          {actions.map((action) => (
            <Button
              key={action.label}
              variant="ghost"
              className={`flex-1 rounded-none ${action.destructive ? 'text-destructive-text' : ''}`}
              onClick={action.onClick}
            >
              {action.label}
            </Button>
          ))}
        </div>
      )}
    </li>
  );
};
