#
# Licensed to the Apache Software Foundation (ASF) under one or more
# contributor license agreements.  See the NOTICE file distributed with
# this work for additional information regarding copyright ownership.
# The ASF licenses this file to You under the Apache License, Version 2.0
# (the "License"); you may not use this file except in compliance with
# the License.  You may obtain a copy of the License at
#
#     http://www.apache.org/licenses/LICENSE-2.0
#
# Unless required by applicable law or agreed to in writing, software
# distributed under the License is distributed on an "AS IS" BASIS,
# WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
# See the License for the specific language governing permissions and
# limitations under the License.
#

# The order of the layers follows how often their inputs change, the ones that
# change least come first, so that a change in the sources only rebuilds the
# last two steps.

# Tools that do not depend on the sources. git is for the commit sha that the
# build reads. Node.js does not bundle corepack, so npm installs it.
FROM node:26-alpine AS base
RUN apk add --no-cache git
RUN npm install -g corepack@0.37.0 && corepack enable pnpm

# Install the dependencies. The version of pnpm is the one of `packageManager`
# in package.json, corepack downloads it in this layer and the builder stage
# below reuses it, because it starts from this stage. The store is a cache
# mount, so a change of the lockfile downloads only the packages that changed.
FROM base AS deps
WORKDIR /app
COPY package.json pnpm-lock.yaml* pnpm-workspace.yaml ./
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
  if [ -f pnpm-lock.yaml ]; then pnpm install --frozen-lockfile --store-dir /pnpm/store; \
  else echo 'Lockfile not found.' && exit 1; \
  fi

# build ui
# The files of the project are copied last, and `.dockerignore` keeps out what
# a local build or test run changes (dist, test-results and so on).
FROM deps AS builder
COPY . .
# `--mode test` (not NODE_ENV=test): the tests must run against the same
# production React the release ships. NODE_ENV=test made Vite bundle
# development React, whose StrictMode double effects wiped the form
# widgets' mount-time values and hid #3395 from every e2e run; the Vite
# mode still hides the devtools and enables the Monaco test seam.
RUN pnpm build --mode test

# embed dashboard ui into apisix
FROM apache/apisix:dev
COPY --from=builder /app/dist /usr/local/apisix/ui/
