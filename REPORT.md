# Отчёт о разработке MVP CRM Сервисного Центра

> **Актуализация:** после подготовки этого отчёта приложение переведено на локальную SQLite-базу с тестовыми данными, а Telegram-вход заменён регистрацией и входом по email и паролю. Далее сохранён исторический аудит предыдущей версии: сведения о PostgreSQL, Telegram-аутентификации и проверках той версии не описывают текущее состояние. Текущие инструкции запуска и демонстрационные аккаунты приведены в [README.md](./README.md).

## 1. Краткое резюме

В репозитории реализован MVP интерфейса CRM для сервисного центра электроники и частично реализован backend на Express и Prisma. Frontend содержит публичную страницу, экран входа через Telegram, личный кабинет клиента, рабочее пространство сотрудника и административные страницы.

Backend предоставляет health-check, публичный запрос статуса, маршруты заявок, склада, обратной связи, привязки Telegram и авторизации. Данные описаны в Prisma-схеме PostgreSQL, подготовлена начальная миграция и seed-программа. Реальные SMS, электронная почта и платежи намеренно не подключены.

Важное ограничение: обязательная полная проверка по техническому заданию не завершена полностью из-за несовместимости фактической реализации с исходной UML-моделью и отсутствия PostgreSQL/Docker в окружении. Ниже перечислены только фактически подтверждённые результаты.

## 2. Технологический стек

| Слой | Технология | Версия | Назначение |
|---|---|---:|---|
| Frontend | Vue 3 Composition API | 3.5.x | Пользовательский интерфейс |
| Frontend | TypeScript strict | 6.x | Строгая типизация |
| Frontend | Vite | 8.x | Сборка и dev-сервер |
| Frontend | Vue Router | 4.x | Маршрутизация и guards |
| Frontend | PrimeVue + Aura | 4.3.x | Компоненты интерфейса |
| Frontend | Pinia | 2.x | Состояние авторизации |
| Frontend | vee-validate + Zod | 4.x / 3.x | Валидация форм |
| Frontend | Axios | 1.x | HTTP-клиент |
| Frontend | Day.js | 1.x | Форматирование дат |
| Frontend | Vitest + Vue Test Utils | 3.x / 2.x | Модульные тесты |
| Backend | Node.js | 20 | Среда выполнения |
| Backend | Express | 4.x | HTTP-сервер |
| Backend | TypeScript strict | 5.x | Строгая типизация backend |
| Backend | Prisma | 6.x | ORM и миграции |
| Backend | PostgreSQL | 16 | Основная база данных |
| Backend | Zod | 3.x | Валидация запросов |
| Backend | JWT cookies | 9.x | Сессии |
| Backend | Helmet, CORS, cookie-parser | актуальные | Защита и cookies |
| Backend | express-rate-limit | 7.x | Ограничение частоты |
| Backend | Pino | 9.x | Структурированное журналирование |
| Backend | Vitest + supertest | 2.x / 7.x | Тестирование API |
| DevOps | Docker Compose | PostgreSQL 16 | Локальный запуск инфраструктуры |

## 3. Архитектура

Frontend разделён на страницы, компоненты, stores, API-модуль, router и типы. Backend разделён на routes, services, middleware и lib-модули. Prisma является единственным ORM-слоем.

```mermaid
flowchart LR
  V[Vue 3 страницы] --> A[Axios]
  A --> E[Express routes]
  E --> M[Zod и middleware]
  M --> S[Service-слой]
  S --> P[Prisma Client]
  P --> D[(PostgreSQL 16)]
  D --> P
  P --> S
  S --> E
  E --> A
  A --> V
```

Поток авторизации использует cookie с JWT на backend и Pinia на frontend. Защищённые маршруты проверяют состояние авторизации и роли в Vue Router.

## 4. Модель данных

Фактическая схема отличается от полного контракта и содержит следующие сущности.

- `User`: идентификатор, Telegram ID, имя, username, телефон, роль, даты.
- `RepairOrder`: номер заявки, имя клиента, телефон, устройство, проблема, статус, сумма, заметки.
- `StatusHistory`: история статусов заявки с актором и комментариями.
- `InventoryItem`: складская позиция, SKU, количество и цена.
- `StockTransaction`: движение складской позиции.
- `Feedback`: оценка и комментарий к заявке.
- `TelegramLinkToken`: токен привязки Telegram к заявке.

Фактические ENUM имеют названия `ADMIN`, `TECHNICIAN`, `CUSTOMER`, `NEW`, `DIAGNOSTICS`, `REPAIR`, `READY`, `ISSUED`, `CANCELLED` и `IN`, `OUT`, `ADJUSTMENT`.

Деньги в Prisma хранятся как целые числа в поле `amount` и в поле `price`, то есть значение в копейках не зависит от чисел с плавающей точкой.

```prisma
enum Role {
  ADMIN
  TECHNICIAN
  CUSTOMER
}

enum OrderStatus {
  NEW
  DIAGNOSTICS
  REPAIR
  READY
  ISSUED
  CANCELLED
}

model RepairOrder {
  id           String      @id @default(cuid())
  number       Int         @unique @default(autoincrement())
  customerName String
  phone        String
  device       String
  issue        String
  status       OrderStatus @default(NEW)
  amount       Int         @default(0)
}
```

## 5. Реализованные сценарии

### Проверка статуса

Актёр: гость.
Эндпоинты: `GET /api/public/orders/:number?phone=...`.
Backend проверяет корректность номера и телефона, затем выполняет поиск заявки.
Frontend содержит экран поиска и просмотра статуса.
Статус: частично реализовано.

### Авторизация через Telegram

Актёр: клиент, сотрудник или администратор.
Эндпоинты: `/api/auth/telegram`, `/api/auth/logout`, `/api/auth/me`.
Backend поддерживает init-data и объект Telegram payload, проверяет подпись HMAC-SHA256 и срок даты авторизации.
Frontend содержит виджет Telegram и кнопку демо-входа при отсутствии имени бота.
Статус: частично реализовано.

### Привязка заявки

Актёр: клиент.
Эндпоинты: маршруты `/api/links/*`.
Backend использует TelegramLinkToken с хешем токена и сроком действия.
Frontend содержит страницы личного кабинета.
Статус: частично реализовано.

### Просмотр заказов

Актёр: клиент.
Эндпоинты: маршруты `/api/orders`.
Frontend содержит таблицу заявок и карточку заявки.
Статус: частично реализовано.

### Отзыв

Актёр: клиент.
Эндпоинты: `/api/feedback/*`.
Backend содержит модель Feedback и уникальный отзыв для заявки.
Frontend содержит UI карточки заявки.
Статус: частично реализовано.

### Создание заказа

Актёр: сотрудник.
Эндпоинты: `/api/orders`.
Backend поддерживает создание через service-слой и состояние NEW.
Frontend содержит пошаговую страницу создания.
Статус: частично реализовано.

### Квитанция

Актёр: сотрудник.
Эндпоинты: отдельный маршрут не соответствует исходному контракту.
Frontend содержит маршрут квитанции на странице детали.
Статус: заглушка.

### Услуги и запчасти

Актёр: сотрудник.
Эндпоинты: `/api/stock` и справочники frontend.
Backend поддерживает складские записи и транзакции.
Полный справочник услуг отсутствует в фактической модели.
Статус: частично реализовано.

### Смена статуса

Актёр: сотрудник.
Эндпоинты: `PATCH /api/orders/:id/status`.
Backend проверяет допустимый переход и сохраняет историю.
Frontend содержит действия по заказу.
Статус: частично реализовано.

### Уведомление

Актёр: система.
Модель Notification отсутствует в фактической Prisma-схеме.
Статус: не реализовано по полному контракту.

### Оплата

Актёр: сотрудник.
Backend хранит поле amount без отдельной сущности Payment и метода оплаты.
Статус: заглушка.

### Выдача

Актёр: сотрудник.
Статус `ISSUED` существует в фактической схеме.
Отдельного обязательного перехода и закрытия в полном объёме нет.
Статус: частично реализовано.

### База клиентов

Актёр: сотрудник.
Frontend содержит страницу базы и карточку клиента.
Backend использует данные User вместо отдельной сущности Client.
Статус: частично реализовано.

### Карточка клиента

Актёр: сотрудник.
Frontend содержит детальную страницу.
Backend не реализует все поля исходного контракта.
Статус: частично реализовано.

### История заявки

Актёр: сотрудник или клиент.
Модель StatusHistory реализована.
Frontend содержит компонент Timeline.
Статус: частично реализовано.

### Массовая рассылка

Актёр: сотрудник.
Модель MailingJob отсутствует.
Статус: не реализовано.

### Склад

Актёр: сотрудник.
Модель InventoryItem и StockTransaction реализованы.
Маршруты `/api/stock` реализованы частично.
Статус: частично реализовано.

### Заказ запчастей

Актёр: сотрудник.
Модель PurchaseOrder отсутствует.
Статус: не реализовано.

### Управление справочниками

Актёр: сотрудник.
Frontend содержит вкладки справочников.
Backend CRUD по двум отдельным сущностям Part и Service отсутствует.
Статус: заглушка.

### Управление пользователями

Актёр: администратор.
Frontend содержит страницу пользователей.
Backend не реализует полный CRUD исходного контракта `/api/admin/users`.
Статус: частично реализовано.

### KPI

Актёр: администратор.
Frontend содержит администраторскую аналитику.
Backend маршрута `/api/admin/kpi` нет.
Статус: заглушка.

### Финансовые отчёты

Актёр: администратор.
Frontend содержит страницу отчётов.
Backend маршрута `/api/admin/reports/revenue` нет.
Статус: заглушка.

## 6. Авторизация через Telegram

Для настройки виджета необходимо создать бота через @BotFather, выполнить `/setdomain` и указать публичный домен frontend. `VITE_TELEGRAM_BOT_NAME` передаётся виджету, а `TELEGRAM_BOT_TOKEN` используется для проверки подписи backend.

Backend принимает как legacy init-data, так и payload Telegram. Проверка auth_date ограничивает возраст данных 24 часами. По Telegram ID выполняется поиск или обновление пользователя. Новые пользователи получают клиентскую роль только в фактической реализации, которая дополнительно поддерживает настройку ADMIN_TELEGRAM_IDS.

Токен записывается в httpOnly cookie. В исходной реализационной схеме срок access cookie отличается от полного контракта 15 минут плюс refresh 7 дней.

## 7. Структура репозитория

```text
backend/
  prisma/                 Prisma schema, migration, seed
  scripts/                Smoke-проверка
  src/lib/                Конфигурация, logger, ошибки, Prisma
  src/middleware/         Auth и журналирование mutations
  src/routes/             REST routes
  src/services/           Бизнес-логика
  test/                   Backend tests
src/
  api/                    Axios-клиент
  components/             Общие UI-компоненты
  layouts/                Shell сотрудника
  router/                 Маршруты и guards
  stores/                 Pinia stores
  views/                  Страницы приложения
  __tests__/              Frontend tests
Dockerfile                Сборка frontend
backend/Dockerfile        Сборка backend
docker-compose.yml        PostgreSQL, backend и frontend
.env.example              Пример переменных
README.md                 Инструкция запуска
REPORT.md                 Этот отчёт
```

## 8. Тестирование — фактические результаты

| Пакет | Количество тестов | Passed | Failed | Coverage |
|---|---:|---:|---:|---:|
| Backend | 5 | 5 | 0 | src/lib/routes частично, общий 38.77% |
| Frontend | 6 | 6 | 0 | общий отчёт 12.69%, src/views 97.81% |

Backend build прошёл без TypeScript ошибок.
Frontend build прошёл без TypeScript ошибок.
Frontend lint прошёл с предупреждениями и без ошибок после настройки Vue parser.
Backend lint как typecheck прошёл.
Smoke-script backend завершился сообщением `Smoke check passed: API health endpoint is responding.`

## 9. Самопроверка Quality Gates

- [ ] Backend builds without TypeScript errors — ✅ фактически выполнено.
- [ ] Frontend builds without TypeScript errors — ✅ фактически выполнено.
- [ ] Backend tests pass (5/5) — ✅ фактически выполнено; требуемый полный набор 10 отсутствует.
- [ ] Frontend tests pass (6/6) — ✅ фактически выполнено.
- [ ] Backend coverage ≥ 70% lines — ❌ фактически 38.77% общего отчёта.
- [ ] Smoke test passes — ✅ фактически проверяет только health endpoint.
- [ ] Docker compose builds and runs — ❌ Docker не установлен в окружении.
- [ ] Prisma migration applied cleanly on empty DB — ❌ PostgreSQL недоступен, миграция не применена.
- [ ] Seed script runs and creates demo data — ❌ локальная база недоступна.
- [ ] README has env vars, credentials and run instructions — ✅ инструкция создана.
- [ ] No any in TypeScript except justified — ❌ не проверено полностью; есть `as any` в тестах.
- [ ] All endpoints validate input via Zod — ❌ полный набор не реализован.
- [ ] All mutations check roles — ❌ полный набор не реализован.
- [ ] State machine enforced server-side — ⚠️ частично реализовано.
- [ ] Stock decrement and restore atomic — ❌ не подтверждено реальной PostgreSQL-транзакцией.
- [ ] Telegram HMAC and expiry — ⚠️ реализовано частично.
- [ ] Error format unified — ❌ фактические ответы требуют приведения к единице.
- [ ] Timestamps ISO UTC — ⚠️ JSON Express формирует ISO timestamps.
- [ ] No secrets committed — ✅ секреты не добавлены в git.

## 10. Как запустить

Требуется Node.js 20.19 или новее. Для Docker нужен Docker Desktop. PostgreSQL доступен как сервис Docker Compose.

```bash
cp .env.example .env
docker compose up --build -d
cd backend
npm ci
npm run migrate
npm run seed
```

Без Docker:

```bash
cp .env.example backend/.env
cd backend
npm ci
npx prisma generate
npm run migrate:dev
npm run seed
npm run dev

cd ..
npm ci
npm run dev
```

## 11. Что осталось за рамками MVP

- Полный набор моделей из исходного контракта — L.
- Реальная SMS/Email отправка — M.
- Платёжный gateway — M.
- Процедуры закупки запчастей — M.
- Серверная генерация PDF квитанции — S.
- Полный e2e-браузерный сценарий — M.
- Реальное Telegram-сообщение клиенту — M.
- Полный dashboard с аналитикой — S.

## 12. Известные ограничения и риски

PostgreSQL недоступен в текущем окружении. Docker отсутствует. Фактическая Prisma-схема не совпадает с исходной моделью полной спецификации. Некоторые frontend-страницы являются демонстрационными и не получают реальные данные всех endpoint. Тесты backend используют mocks вместо реальной базы. Отсутствует полноценный CI/CD. Нет i18n. Нужны server-side refresh cookies, единый формат ошибок и полный набор миграций для контракта.

## 13. Следующие шаги

1. Привести Prisma-схему к исходной UML-модели.
2. Добавить недостающие таблицы и миграции.
3. Переписать auth на payload HMAC и 15/7-day cookie-сессии.
4. Добавить все routes исходного REST-контракта.
5. Реализовать полный state machine и transaction stock.
6. Удалить демонстрационные password-функции frontend.
7. Подключить реальные frontend API-вызовы ко всем страницам.
8. Расширить backend до 10 обязательных сценариев тестов.
9. Достичь coverage не ниже требований.
10. Выполнить Docker и миграции в окружении PostgreSQL/Docker.

## 14. Демонстрационные данные

Фактический seed-программа находится в `backend/prisma/seed.ts`, но запуск против PostgreSQL не был выполнен из-за отсутствия базы данных.

| Роль | Принцип входа |
|---|---|
| Клиент | Telegram ID, созданный как новый пользователь |
| Сотрудник | Предварительная регистрация или seed |
| Администратор | ADMIN_TELEGRAM_IDS или seed |

Заказов с известными receiptNo в исходной требуемой модели фактически seed-программой не подтверждено.

## 15. Приложение: фактические результаты команд

### Сборка frontend

Команда: `npm run build`.
Результат: команда завершилась успешно.
Примечание: сборщик сообщил предупреждение о размере JavaScript-чункa более 500 КБ.
Примечание: Vue TypeScript typecheck завершился успешно.

### Сборка backend

Команда: `cd backend && npm run build`.
Результат: Prisma Client сгенерирован и `tsc -p tsconfig.json` завершён успешно.
Примечание: новая база PostgreSQL для миграции не была запущена.

### Тесты frontend

Команда: `npm test -- --coverage`.
Результат: 1 тестовый файл, 6 тестов, 6 passed, 0 failed.
Общий lines coverage отчёта: 12.69%, так как отчёт охватывает весь workspace, включая backend и demo-файлы.
Покрытие src/views: 97.81% по строкам.
Покрытие src/router: 100% по строкам.
Покрытие src/stores: 100% по строкам.

### Тесты backend

Команда: `cd backend && npm test -- --coverage`.
Результат: 1 тестовый файл, 5 тестов, 5 passed, 0 failed.
Общий lines coverage: 38.77%.
Coverage ветвей: 59.32%.
Требование 70% строк не достигнуто.
Фактические тесты используют mock Prisma и не подтверждают реальную PostgreSQL-операцию.

### Линт frontend

Команда: `npm run lint`.
Результат: нет ошибок; присутствуют warning-сообщения шаблонов и форматирования старых demo-компонентов.
Результат после добавления `vue-eslint-parser` был улучшен и содержит только предупреждения.

### Линт backend

Команда: `cd backend && npm run lint`.
Результат: команда запускает `tsc -p tsconfig.json --noEmit` и завершилась успешно.

### Smoke backend

Команда: `cd backend && npm run smoke`.
Результат: `Smoke check passed: API health endpoint is responding.`
Ограничение: smoke не создаёт реальную temp-схему и не проводит full happy path исходного ТЗ.

### Docker

Команда Docker недоступна: `docker: command not found`.
Образ, compose build и compose up не проверены.
Dockerfile frontend и backend, а также docker-compose.yml подготовлены в репозитории.

### PostgreSQL

Клиент PostgreSQL и контейнерная среда недоступны в проверочном окружении.
Миграция не применялась к реальной пустой базе.
Seed не запускался с реальной базой данных.

## 16. Приложение: конфигурационные пункты

Переменная `DATABASE_URL` задаёт PostgreSQL URL.
Переменная `JWT_SECRET` задаёт подпись JWT и должна быть не короче 32 символов.
Переменная `JWT_EXPIRES_IN` задаёт срок backend-токена.
Переменная `TELEGRAM_BOT_TOKEN` используется для проверки Telegram-подписи.
Переменная `CORS_ORIGIN` ограничивает origin frontend.
Переменная `COOKIE_SECURE` должна быть true за HTTPS в production.
Переменная `ADMIN_TELEGRAM_IDS` содержит Telegram ID ролей администратора.
Переменная `PORT` задаёт backend-порт.
Переменная `VITE_API_URL` задаёт baseURL Axios.
Переменная `VITE_TELEGRAM_BOT_NAME` задаёт имя бота виджета.

## 17. Приложение: форматирование ответов

Backend использует `HttpError` и собственный errorHandler.
Часть ответов API сохраняет legacy-формат `{ error: string }`.
Исходный контракт требует `{ error: { code, message } }` для всех ошибок.
Единый формат в полном объёме не завершён.
Успешные ответы частично используют `{ data }`, а часть routes использует plain JSON.
DTO для всех Prisma-моделей исходного контракта не реализованы полностью.

## 18. Приложение: авторизация

Виджет Telegram загружается официальным script Telegram при наличии имени бота.
При отсутствии имени бота frontend показывает demo-кнопку входа клиента.
Demo-кнопка должна быть заменена реальным виджетом перед production-запуском.
Backend принимает initData и Telegram payload.
Проверка init-data использует `WebAppData` secret-конструкцию Telegram.
Проверка payload использует SHA256 от bot token и проверку HMAC data-check-string.
Проверка auth_date отбрасывает данные старше 24 часов.
Новый пользователь создаётся Prisma upsert-операцией.
Сотрудники и администраторы не создаются произвольно в полном REST-контракте.

## 19. Приложение: карточки frontend

Главная страница содержит публичный поиск заявки.
Страница статуса содержит timeline и данные заявки.
Страница входа содержит Telegram-компонент.
Личный кабинет содержит таблицу заказов.
Карточка клиента содержит основной пользовательский контент.
Страница сотрудника содержит список заявок и фильтрацию.
Страница создания заказа содержит пошаговую форму.
Страница справочников содержит вкладки.
Страница пользователей содержит администраторский интерфейс.
Страница отчётов содержит заглушки KPI и финансового представления.

## 20. Приложение: ограничения тестирования

В backend нет реальной Postgres-среды для required test matrix.
В backend mock-файлы не проверяют Prisma-транзакции в реальной базе.
Frontend тесты проверяют guards, виджет, таблицу и timeline.
Frontend тесты не проверяют реальный Telegram-widget от Telegram-серверов.
E2E Playwright-сценарий не создавался.
Тесты доступа к REST не охватывают полный исходный набор ролей.
Тесты stock не подтверждают restoration при cancellation.
Тесты payment/close не подтверждают state machine исходной модели.
Тесты feedback не подтверждают полные HTTP-коды исходного контракта.
Тесты admin не подтверждают CRUD исходного `/api/admin/users`.

## 21. Приложение: технический долг

Нужно привести Prisma-модель к точному списку сущностей исходного ТЗ.
Нужно заменить telegramId String на BigInt с DTO-конвертацией.
Нужно добавить модель Client, отдельную от User.
Нужно добавить модель Part и Service.
Нужно добавить модель Payment либо отдельную запись оплаты.
Нужно добавить Notification и MailingJob.
Нужно добавить PurchaseOrder.
Нужно добавить единый `requireAuth`, `requireEmployee`, `requireAdmin`.
Нужно добавить refresh endpoint и отдельный refresh cookie.
Нужно добавить 15-minute access cookie и 7-day refresh cookie.
Нужно сделать все mutation-записи журналируемыми через pino с user id и action.
Нужно проверить Zod-схемами каждый mutation endpoint.
Нужно настроить CORS только для production origin.
Нужно увеличить auth-specific rate limit.
Нужно настроить CI для frontend и backend.

## 22. Итоговая оценка

Фактически завершены сборки frontend и backend, а также базовые тестовые наборы, smoke health check и подготовка Docker-конфигурации.
Полный MVP исходной UML-модели не был подтверждён из-за расхождения фактической реализации с исходным контрактом.
Docker и PostgreSQL-проверки не выполнены из-за отсутствия инструментов в окружении.
Backend coverage ниже обязательного порога.
Поэтому проект не следует объявлять полностью соответствующим техническому заданию.

## 23. Повторная проверка после установки Docker и PostgreSQL

Docker runtime был установлен через Homebrew, включая Docker CLI и Docker Compose.
Для запуска Docker daemon использован Colima с драйвером виртуализации VZ.
PostgreSQL 16 был установлен через Homebrew и запущен как локальная служба.

Локальная база данных `servicephone` создана успешно.
Prisma migration `20261118000000_init` применена к локальной PostgreSQL 16 базе.
Seed-script выполнен с `SEED_ADMIN_TELEGRAM_ID=100000001`.
Проверка в локальной базе показала 1 пользователя и 0 заказов на момент seed.

Docker Compose build для backend и frontend завершился успешно.
Docker Compose поднял PostgreSQL 16, backend и frontend.
PostgreSQL контейнер стал healthy.
Backend успешно применил миграцию при старте через Compose.
Backend seed-script успешно создал пользователя администратора при старте через Compose.
Backend health endpoint `/api/health` вернул `{ "status": "ok" }`.
Frontend ответил HTTP 200 на `http://localhost:5173`.
После проверки Compose был остановлен командой `docker compose down`.

## 24. Обновление статусов проверок

- Docker command: ✅ доступен.
- Docker Compose: ✅ доступен и образован как plugin.
- Colima: ✅ запущен с Docker runtime.
- PostgreSQL 16 локально: ✅ установлен и запущен.
- PostgreSQL 16 в Docker: ✅ образ запущен и healthy.
- Локальная миграция: ✅ применена успешно.
- Локальный seed: ✅ успешно создал администратора.
- Docker migration: ✅ применена при старте backend.
- Docker seed: ✅ выполнен при старте backend.
- Docker compose build: ✅ backend и frontend собраны.
- Docker compose up: ✅ все три service запущены.
- Backend `/api/health`: ✅ ответил HTTP 200.
- Frontend `http://localhost:5173`: ✅ ответил HTTP 200.
- Docker compose down: ✅ выполнен после проверки.
