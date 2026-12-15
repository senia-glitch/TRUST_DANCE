# TRUST DANCE backend

FastAPI на личном стеке event-infra + core-package + fastbase, PostgreSQL 17, Python 3.14.
Миграции явные (Alembic): при старте приложение проверяет схему и само её не меняет.

## Первый запуск (Windows, PowerShell, из папки `backend`)

```powershell
py -3.14 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-tested.txt
.\.venv\Scripts\python.exe -m scripts.configure
```

`scripts.configure` один раз создаёт локальный `.env` с паролем БД и `CORE_JWT_SECRET` (файл в git не попадает).

## Запуск для разработки

```powershell
powershell -ExecutionPolicy Bypass -File run-dev.ps1
```

Скрипт поднимает PostgreSQL в Docker (`127.0.0.1:55433`, том `trustdans_data`), применяет миграции к БД `trustdans` и запускает API на http://127.0.0.1:8010 (OpenAPI: `/docs`).

## Проверки

```powershell
.\.venv\Scripts\python.exe -m scripts.check
.\.venv\Scripts\python.exe -m scripts.check --integration --database trustdans_test
```

Интеграционные тесты работают только с отдельной БД `trustdans_test` и удаляют созданных ими пользователей.

## API (`/api/v1`)

| Метод и путь | Доступ | Назначение |
|---|---|---|
| `POST /auth/register`, `POST /auth/login` | все | регистрация и вход (по имени или почте), ответ — access-токен |
| `GET /me`, `PUT /me` | вход | профиль: имя, почта, телефон |
| `GET /plans` | все | тарифы и цены |
| `GET /subscription`, `POST /subscription/checkout` | вход | пробный период 14 дней, оформление тарифа на 30 дней без оплаты |
| `GET/POST /projects`, `GET/PUT/DELETE /projects/{id}` | вход | проекты редактора; чужие проекты недоступны (404) |
| `GET /reviews`, `POST /reviews` | все / вход | лента отзывов; автор берётся из профиля |
| `GET /health`, `GET /ready` | все | живость и готовность (HTTP → core → PostgreSQL) |

Ошибки возвращаются конвертом fastbase: `{"success": false, "error": {"code", "message", "details"}}`.

## Доступ

У участника одна роль: `guest` (без токена) или `user` (роль записана сервером в JWT). Разрешённые внешние сценарии каждой роли перечислены в `config/access.toml`; всё, что не перечислено, запрещено. Недействительный или refresh-токен даёт 401 и не превращается в гостя.

## Ограничения

- JWT HS256 без отзыва и refresh: access-токен живёт 12 часов (`CORE_ACCESS_TOKEN_MINUTES`), выход удаляет токен только в браузере.
- Нет отправки писем: сброс пароля и подтверждение почты не реализованы.
- Оплата не подключена: `checkout` сразу активирует тариф и не принимает платёжные данные.
- `/docs` и `/openapi.json` открыты: это решение для локальной разработки, при публикации их нужно закрыть.
- Один процесс (`FAT_WORKERS=1`); нагрузочная проверка не выполнялась.

## Docker целиком

Весь проект (собранный фронтенд + API + PostgreSQL) запускается из корня репозитория командой `docker compose up --build` и открывается на http://localhost:8090; подробности в корневом `README.md`. Образ собирает корневой `Dockerfile`. Порядок старта задаёт `docker/entrypoint.sh`: чтение секретов из тома → `scripts.migrate` → `scripts.seed_demo` (отдельный процесс) → сервер.

`compose.yaml` в этой папке нужен только для разработки (Compose-проект `trustdans-dev`): PostgreSQL на `127.0.0.1:55433` с рабочей и тестовой БД.
