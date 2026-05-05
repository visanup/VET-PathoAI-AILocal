FROM node:22-alpine AS base

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY Backend ./Backend
COPY Frontend ./Frontend
COPY manifests ./manifests

ENV NODE_ENV=production

FROM base AS api
EXPOSE 3001
CMD ["node", "Backend/api/src/server.js"]

FROM base AS worker
CMD ["node", "Backend/workers/inference/src/server.js"]

FROM base AS web
EXPOSE 3000
CMD ["node", "Frontend/web/server.js"]
