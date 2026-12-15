# Trust Dance на сервере рядом с другим сайтом

Схема: сайт открывается как `https://<существующий-домен>/trustdans/`. Домен, сертификат и nginx уже есть
и обслуживают другой проект; Trust Dance добавляет к ним только маршрут `/trustdans/`.

```
браузер ──https──> nginx (443, сертификат домена)
                     ├── /            → другой проект (без изменений)
                     └── /trustdans/  → 127.0.0.1:8090 → контейнер app (префикс снимается)
```

- Фронтенд собирается с `TRUSTDANS_BASE_PATH=/trustdans/`: ссылки, картинки и запросы к API идут под этим путём.
- Контейнер слушает только `127.0.0.1:8090`, снаружи напрямую недоступен.
- Compose-проект `trustdans` (тома `trustdans_pgdata`, `trustdans_secrets`, сеть `trustdans_default`) не пересекается
  с контейнерами и томами другого проекта. `deploy/compose.server.yaml` ограничивает память: app 384 МБ, db 256 МБ.
- `/trustdans/docs` и `/trustdans/openapi.json` закрыты в nginx.

## Установка (Ubuntu, Docker, nginx на хосте)

```bash
git clone https://github.com/senia-glitch/TRUST_DANCE.git /opt/trustdans
cd /opt/trustdans
TRUSTDANS_BASE_PATH=/trustdans/ docker compose -f compose.yaml -f deploy/compose.server.yaml up -d --build --wait

cp deploy/nginx-trustdans-location.conf /etc/nginx/snippets/trustdans-location.conf
# в server-блок `listen 443 ssl` существующего сайта добавить строку:
#     include /etc/nginx/snippets/trustdans-location.conf;
nginx -t && systemctl reload nginx
```

На слабом сервере образ можно собрать на другом компьютере (`TRUSTDANS_BASE_PATH=/trustdans/ docker compose build`)
и перенести: `docker save trustdans:local | gzip | ssh <сервер> 'gunzip | docker load'`, затем `up -d` без `--build`.

## Обновление и удаление

- Обновить: `git pull`, затем та же команда `up -d --build --wait` (данные в томах сохраняются).
- Остановить: `docker compose -f compose.yaml -f deploy/compose.server.yaml down` (данные сохраняются).
- Убрать с сервера полностью: удалить строку `include` и файл из `/etc/nginx/snippets`, `nginx -t && systemctl reload nginx`,
  затем `docker compose ... down -v` (удаляет данные и секреты Trust Dance) и папку `/opt/trustdans`.
