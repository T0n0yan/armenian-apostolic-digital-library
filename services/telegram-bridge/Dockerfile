FROM node:22-bookworm-slim AS dependencies

ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH

RUN corepack enable
WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile --prod=false --ignore-scripts \
    && pnpm exec tsx --version

FROM node:22-bookworm-slim AS runtime

ENV NODE_ENV=production
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH

RUN corepack enable
WORKDIR /app

COPY --from=dependencies /app/node_modules ./node_modules
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY shared ./shared
COPY services/telegram-bridge ./services/telegram-bridge
# The cloud sync writes D1/R2 through Wrangler, which resolves bindings from wrangler.jsonc.
COPY wrangler.jsonc ./

RUN chown -R node:node /app
USER node

CMD ["node", "--import", "tsx", "services/telegram-bridge/src/cloud-import.ts", "watch"]

# Ինչ է անում այս ֆայլը. Telegram → Cloudflare համաժամեցման կոնտեյներ (VPS-ի տարբերակ,
# deployment/docker-compose.yml)։ Հիմնական համաժամեցումը GitHub Actions-ում է (cloud-sync.yml)։
