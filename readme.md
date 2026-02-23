# WB Tariffs Service

Сервис выполняет две регулярные задачи:
- ежечасно получает тарифы WB (`/api/v1/tariffs/box`) и сохраняет их в PostgreSQL;
- ежечасно выгружает актуальные тарифы из PostgreSQL в `N` Google-таблиц по ID, в лист `stocks_coefs`, с сортировкой по возрастанию коэффициента.

## Что важно по логике

- Хранение в БД: daily snapshot (для каждой даты один актуальный набор тарифов).
- В течение одного дня данные обновляются через upsert по ключу `warehouse_name + date`.
- Планировщик запускает единый hourly sync: сначала WB -> PostgreSQL, затем PostgreSQL -> Google Sheets.
- Для сортировки используется коэффициент:
  - основной: `box_delivery_coef_expr`;
  - fallback: `box_storage_coef_expr`.

## Запуск одной командой

```bash
docker compose up
```

Этого достаточно для старта контейнеров `postgres` и `app`.

По умолчанию используются тестовые значения:
- `POSTGRES_DB=postgres`
- `POSTGRES_USER=postgres`
- `POSTGRES_PASSWORD=postgres`

## Архитектура

```
App → SchedulerService (node-cron)
  ├── WBService (API WB, нормализация)
  │     └── TariffRepository (PostgreSQL)
  └── GoogleSheetsService
        └── TariffRecord[] (из TariffRepository)
```

## Структура проекта

```
src/
├── app.ts              — точка входа, миграции, scheduler, health
├── config/             — env, knex, log4js
├── postgres/           — knex, миграции
├── repositories/       — TariffRepository
├── services/           — WBService, GoogleSheetsService, SchedulerService
├── types/              — типы WB API
└── utils/              — parseCoefficient, getDateInTimezone
```

## Конфигурация

Для локального запуска создайте `.env` из `.env.example`.

#### Переменные окружения

| Переменная | Описание | Пример |
|------------|----------|--------|
| WB_API_TOKEN | Токен API WB (обязателен) | — |
| GOOGLE_SHEETS_CREDENTIALS_PATH | Путь к credentials в контейнере | /run/secrets/google-credentials |
| GOOGLE_SHEETS_CREDENTIALS_FILE | Файл на хосте для Docker Secret | ./google-credentials.json |
| GOOGLE_SHEETS_SPREADSHEET_IDS | ID таблиц через запятую | — |

Полный пример см. в `.env.example`.

## Настройка Google Sheets

1. Создайте Service Account в Google Cloud и включите Google Sheets API.
2. Сохраните ключ в `google-credentials.json` в корне проекта (или укажите путь в `GOOGLE_SHEETS_CREDENTIALS_FILE`).
3. Выдайте доступ к нужным таблицам на email Service Account.
4. Укажите ID таблиц в `GOOGLE_SHEETS_SPREADSHEET_IDS` через запятую.
5. При первой синхронизации сервис проверит/создаст лист `stocks_coefs`.

Ключ передаётся через Docker Secrets (монтируется в `/run/secrets/google-credentials`).

## Проверка работоспособности

- Поднять сервис:
  - `docker compose up`
- Проверить логи приложения:
  - в логах должен быть запуск миграций и scheduler.
- Проверить, что тарифы сохраняются в БД:
  - `docker compose exec postgres psql -U postgres -d postgres -c "select date, count(*) from tariffs group by date order by date desc;"`
- Проверить, что строки выгружаются в Google Sheets:
  - в каждом spreadsheet ID должен обновляться лист `stocks_coefs`;
  - данные должны быть отсортированы по возрастанию коэффициента.
