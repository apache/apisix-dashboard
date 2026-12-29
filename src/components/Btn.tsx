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
import { buttonVariants } from '@api7/ui-components';
import { createLink } from '@tanstack/react-router';
import { type ComponentProps, forwardRef } from 'react';

type BtnStyle = NonNullable<Parameters<typeof buttonVariants>[0]>;
type RouteLinkBtnProps = ComponentProps<'a'> & {
  variant?: BtnStyle['variant'];
  size?: BtnStyle['size'];
};

/**
 * A router link that looks like a button. It stays an anchor for the
 * accessibility tree, so locate it with the `link` role.
 */
const BtnLinkComponent = forwardRef<HTMLAnchorElement, RouteLinkBtnProps>(
  ({ variant, size, className, ...props }, ref) => (
    <a
      ref={ref}
      className={buttonVariants({ variant, size, className })}
      {...props}
    />
  )
);
BtnLinkComponent.displayName = 'RouteLinkBtn';

export const RouteLinkBtn = createLink(BtnLinkComponent);
