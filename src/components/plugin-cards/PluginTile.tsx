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
import { Badge, type BadgeColor, Button, Switch } from '@api7/ui-components';
import { useTranslation } from 'react-i18next';

import { PluginDocsLink } from '@/components/form-slice/FormItemPlugins/PluginDocsLink';

import { pluginDescription, pluginIcon } from './assets';

export type TileAction = {
  label: string;
  onClick: () => void;
  destructive?: boolean;
};

export type PluginTileProps = {
  /** A card without a plugin stands for an empty global rule. */
  plugin?: string;
  title?: string;
  ruleId?: string;
  badges?: { label: string; color: BadgeColor }[];
  note?: string;
  toggle?: { checked: boolean; disabled?: boolean; onToggle: () => void };
  actions: TileAction[];
};

/** One plugin as a card: what it is, whether it is on and what can be done. */
export const PluginTile = (props: PluginTileProps) => {
  const { plugin, ruleId, badges = [], note, toggle, actions } = props;
  const { t, i18n } = useTranslation();
  const title = props.title ?? plugin ?? '';
  const description = plugin && pluginDescription(plugin, i18n.language);

  return (
    <li
      className="flex flex-col rounded-container border border-border bg-card"
      data-testid={`plugin-${plugin ?? ''}`}
      data-rule={ruleId}
    >
      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            data-slot="plugin-icon"
            className="size-12 shrink-0 rounded-md border border-border bg-white bg-contain bg-center bg-no-repeat bg-origin-content p-1"
            style={{ backgroundImage: `url("${pluginIcon(plugin ?? '')}")` }}
          />
          <h3
            className="m-0 min-w-0 flex-1 truncate text-base font-semibold"
            title={title}
          >
            {title}
          </h3>
          {plugin && <PluginDocsLink name={plugin} />}
          {toggle && (
            <Switch
              aria-label={t('pluginCards.enable', { name: title })}
              checked={toggle.checked}
              disabled={toggle.disabled}
              onCheckedChange={toggle.onToggle}
            />
          )}
        </div>
        {description && (
          <p
            className="m-0 line-clamp-3 min-h-[3lh] text-sm text-muted-foreground"
            title={description}
          >
            {description}
          </p>
        )}
        {badges.length > 0 && (
          <div className="mt-auto flex flex-wrap items-center gap-1.5">
            {badges.map((b) => (
              <Badge
                key={b.label}
                color={b.color}
                className="max-w-full truncate"
                title={b.label}
              >
                {b.label}
              </Badge>
            ))}
          </div>
        )}
        {note && <p className="m-0 text-xs text-muted-foreground">{note}</p>}
      </div>
      <div className="flex divide-x divide-border border-t border-border">
        {actions.map((action) => (
          <Button
            key={action.label}
            variant="ghost"
            className={`h-10 flex-1 rounded-none ${action.destructive ? 'text-destructive-text' : ''}`}
            onClick={action.onClick}
          >
            {action.label}
          </Button>
        ))}
      </div>
    </li>
  );
};
