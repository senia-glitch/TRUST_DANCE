# trustdans

Минимальное приложение на event-infra + core-package + fastbase + PostgreSQL.
Бизнес-таблиц и демонстрационных заметок нет. Python 3.14, PostgreSQL 17.

1. Создайте окружение проекта и установите `requirements-tested.txt` его Python.
2. `python -m scripts.configure` создаёт `.env` один раз; настройте отдельные
   `POSTGRES_DB=trustdans` и `POSTGRES_TEST_DB=trustdans_test`, адрес и порт БД.
3. Для отдельной локальной БД: `docker compose up -d db --wait`.
4. `python -m scripts.migrate --database trustdans` применяет начальную ревизию.
5. `python -m scripts.check` и `python -m scripts.check --integration --database trustdans_test`.
6. `python -m app.main`: локально 127.0.0.1:8000, `/docs` — OpenAPI.

`/api/v1/health` проверяет HTTP, `/api/v1/ready` выполняет HTTP → core → SELECT 1
в PostgreSQL. При недоступной БД readiness возвращает 503. Старт проверяет схему
и ревизию, не генерирует и не применяет миграции. Начальная ревизия создаёт
только служебную таблицу Alembic. Не применяйте профиль поверх чужой БД.

Полностью в Docker: `docker compose build app`, `docker compose run --rm migrate`,
`docker compose up -d app --wait`. Внешний порт — 8000.
`docker compose down` сохраняет данные. Тестовая БД создаётся init-скриптом только
на новом томе. Удаление томов не входит в проверку. Доступ пользователей,
публикация и резервное копирование определяются задачей проекта.
