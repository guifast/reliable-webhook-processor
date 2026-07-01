FROM node:22-alpine AS base
WORKDIR /app
RUN corepack enable

FROM base AS deps
COPY package.json pnpm-lock.yaml* pnpm-workspace.yaml turbo.json ./
COPY apps/console/package.json apps/console/package.json
COPY packages/typescript-config packages/typescript-config
RUN pnpm install --frozen-lockfile=false

FROM deps AS build
COPY . .
RUN pnpm --filter @rwp/console build

FROM base AS runner
ENV NODE_ENV=production
ENV PORT=3334
COPY --from=build /app/apps/console/.next/standalone ./
COPY --from=build /app/apps/console/.next/static ./apps/console/.next/static
COPY --from=build /app/apps/console/public ./apps/console/public
EXPOSE 3334
CMD ["node", "apps/console/server.js"]
