FROM node:24-slim AS build
WORKDIR /repo
COPY package.json package-lock.json ./
COPY packages/config/package.json packages/config/
COPY packages/contracts/package.json packages/contracts/
COPY packages/api-client/package.json packages/api-client/
COPY apps/web/package.json apps/web/
RUN npm ci --workspace @podocare/web --include-workspace-root=false
COPY packages packages
COPY apps/web apps/web
RUN npm run build -w @podocare/web

FROM nginxinc/nginx-unprivileged:1.29-alpine
COPY infrastructure/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repo/apps/web/dist /usr/share/nginx/html
EXPOSE 8080
