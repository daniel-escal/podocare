# Contexto de construcción: la raíz del repositorio.
FROM node:24-slim AS build
WORKDIR /repo
COPY package.json package-lock.json ./
COPY packages/config/package.json packages/config/
COPY packages/contracts/package.json packages/contracts/
COPY packages/api-client/package.json packages/api-client/
COPY apps/api/package.json apps/api/
RUN npm ci --workspace @podocare/api --include-workspace-root=false
COPY packages packages
COPY apps/api apps/api
RUN npm run build -w @podocare/contracts && npm run build -w @podocare/api

FROM node:24-slim
ENV NODE_ENV=production
WORKDIR /repo
COPY --from=build --chown=node:node /repo ./
USER node
WORKDIR /repo/apps/api
EXPOSE 4000
HEALTHCHECK --interval=15s --timeout=3s --start-period=10s CMD ["node", "-e", "fetch('http://localhost:4000/api/v1/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
CMD ["node", "dist/main.js"]
