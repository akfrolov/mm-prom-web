# Образы закреплены по digest (индекс multi-arch): теги node:24-alpine/nginx:alpine
# периодически обновляются, и каждый такой апдейт ломает кэш слоёв и тянет
# десятки мегабайт заново. Обновлять digest осознанно.
FROM node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f AS build
WORKDIR /app

# В контейнере нет IPv6-маршрута, а DNS иногда отдаёт только AAAA — node
# предпочитает IPv4 и не зависает на недоступном адресе.
ENV NODE_OPTIONS=--dns-result-order=ipv4first
ENV ASTRO_SITE=https://mm-prom.ru
ENV MMPROM_ENV=prod

# npm-кэш переживает пересборки: без него npm ci каждый раз качает все пакеты.
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm \
    npm ci --no-audit --no-fund --prefer-offline \
    --fetch-retries=5 --fetch-retry-mintimeout=2000 \
    --fetch-retry-maxtimeout=60000 --fetch-timeout=600000

COPY . .

# Кэш шрифтов Astro Fonts API: скачанные Inter/Manrope переиспользуются,
# и сборка не зависит от доступности fonts.gstatic.com при каждом деплое.
# Три попытки: загрузка шрифтов из Google периодически обрывается, и раньше
# это валило весь деплой.
RUN --mount=type=cache,target=/app/node_modules/.astro \
    --mount=type=cache,target=/app/node_modules/.vite \
    sh -c 'for i in 1 2 3; do npm run build && exit 0; echo "build attempt $i failed"; sleep 5; done; exit 1'

FROM nginx:alpine@sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
