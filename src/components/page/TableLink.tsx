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
import { createLink } from '@tanstack/react-router';
import { type ComponentProps, forwardRef } from 'react';

/**
 * A router link inside a table cell. It is `inline-block`, so that the ring of
 * its focus is round its text and not round the cell, and it cuts a long text
 * to one line. Give the whole text as `title`.
 */
const TableAnchor = forwardRef<HTMLAnchorElement, ComponentProps<'a'>>(
  ({ className, ...props }, ref) => (
    <a
      ref={ref}
      className={`inline-block max-w-full truncate align-bottom text-primary-text no-underline hover:underline ${className ?? ''}`}
      {...props}
    />
  )
);
TableAnchor.displayName = 'TableLink';

/** Give it `search={true}` where the list stays under what it links to. */
export const TableLink = createLink(TableAnchor);
