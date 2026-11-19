# Service Phone CRM

CRM MVP для сервисного центра ремонта электроники.

## Технологии

- Frontend: Vue 3, TypeScript strict, Vite, Vue Router 4, PrimeVue 4, Pinia, vee-validate, Zod, Axios, Day.js, Vitest.
- Backend: Node.js 20, Express 4, TypeScript strict, Prisma, PostgreSQL 16, Zod, JWT, Telegram Login Widget, Pino.
- DevOps: Docker, Docker Compose, Prisma Migrate.

## Предварительные требования

- Node.js 20.19 или новее.
- Docker Desktop с Docker Compose или локальный PostgreSQL 16.
- Telegram-бот, созданный через @BotFather.

## Настройка Telegram

1. Создайте бота через @BotFather командой `/newbot`.
2. Выполните `/setdomain` и укажите домен frontend.
3. Скопируйте имя бота в `VITE_TELEGRAM_BOT_NAME`.
4. Скопируйте токен бота в `TELEGRAM_BOT_TOKEN`.
5. Сотрудники должны быть предварительно зарегистрированы.

## Быстрый запуск через Docker

```bash
cp .env.example .env
docker compose up --build -d
cd backend
npm ci
npm run migrate
npm run seed
```

Frontend: `http://localhost:5173`. Backend: `http://localhost:3000`. Проверка здоровья: `http://localhost:3000/healthz`.

## Локальный запуск без Docker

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

## Переменные окружения

| Переменная | Назначение | Пример |
|---|---|---|
| DATABASE_URL | Подключение к PostgreSQL | postgresql://postgres:postgres@localhost:5432/servicephone |
| JWT_SECRET | Секрет JWT; минимум 32 символа | random-secret-at-least-32-characters |
| JWT_EXPIRES_IN | Срок действия токена | 7d |
| TELEGRAM_BOT_TOKEN | Токен Telegram-бота | 123456:ABC |
| CORS_ORIGIN | Разрешённый origin frontend | http://localhost:5173 |
| COOKIE_SECURE | Secure-cookie | false |
| ADMIN_TELEGRAM_IDS | Telegram ID администраторов | 123456789 |
| PORT | Порт backend | 3000 |
| VITE_API_URL | URL backend для Axios | http://localhost:3000 |
| VITE_TELEGRAM_BOT_NAME | Имя бота для виджета | service_center_bot |

## Команды frontend

```bash
npm run dev
npm run build
npm run lint
npm test -- --coverage
```

## Команды backend

```bash
npm run dev
npm run build
npm run lint
npm test -- --coverage
npm run smoke
npm run migrate
npm run seed
```

## Маршруты frontend

- `/` — публичная стартовая страница.
- `/status/:receiptNo` — статус заявки.
- `/login` — вход через Telegram.
- `/me` — заявки клиента.
- `/staff/orders` — заявки сотрудника.
- `/staff/clients` — база клиентов.
- `/staff/catalogs` — справочники.
- `/admin/users` — пользователи.
- `/admin/reports` — отчёты.
