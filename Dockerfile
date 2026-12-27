# Demo pública en un solo contenedor: la API sirve también la web y los datos se recrean a diario.
# Para una instalación normal usa docker-compose.yml y las imágenes de infrastructure/.
FROM node:24-slim AS build
WORKDIR /repo
COPY package.json package-lock.json ./
COPY packages/config/package.json packages/config/
COPY packages/contracts/package.json packages/contracts/
COPY packages/api-client/package.json packages/api-client/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN npm ci --workspace @podocare/api --workspace @podocare/web --include-workspace-root=false
COPY packages packages
COPY apps/api apps/api
COPY apps/web apps/web
RUN npm run build -w @podocare/contracts && npm run build -w @podocare/api \
  && VITE_DEMO=true npm run build -w @podocare/web

FROM node:24-slim AS api-deps
WORKDIR /repo
COPY package.json package-lock.json ./
COPY packages/config/package.json packages/config/
COPY packages/contracts/package.json packages/contracts/
COPY packages/api-client/package.json packages/api-client/
COPY apps/api/package.json apps/api/
# Incluye Prisma y tsx, que aplican las migraciones y recrean los datos.
RUN npm ci --workspace @podocare/api --include-workspace-root=false

FROM node:24-slim
ENV NODE_ENV=production DEMO_MODE=true WEB_ROOT=/repo/apps/web/dist PORT=4000
WORKDIR /repo
COPY --from=api-deps /repo ./
COPY --from=build /repo/packages packages
COPY --from=build /repo/apps/api apps/api
COPY --from=build /repo/apps/web/dist apps/web/dist
USER node
WORKDIR /repo/apps/api
EXPOSE 4000
# Sin JWT_SECRET, cada arranque genera uno: la web renueva la sesión sola con su cookie.
CMD ["sh", "-c", "export JWT_SECRET=${JWT_SECRET:-$(node -p 'crypto.randomBytes(48).toString(\"base64url\")')} && npx prisma migrate deploy && exec node dist/main.js"]
