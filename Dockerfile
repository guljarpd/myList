FROM node:20-alpine AS base
WORKDIR /app
COPY package.json package-lock.json* yarn.lock* pnpm-lock.yaml* ./
RUN npm ci || yarn install --frozen-lockfile || pnpm install --frozen-lockfile
COPY tsconfig.json tsconfig.build.json .eslintrc.json jest.config.ts ./
COPY src ./src
COPY scripts ./scripts
RUN npm run build

FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=base /app/dist ./dist
COPY package.json package-lock.json ./
RUN npm ci --omit=dev || npm install --omit=dev
EXPOSE 4000
CMD ["node", "dist/index.js"]
