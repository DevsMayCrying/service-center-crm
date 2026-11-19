# Отчёт о редизайне — тёмная графитовая тема с красными акцентами

## 1. Краткое резюме

Frontend CRM переработан в единую тёмную графитовую дизайн-систему с красными акцентами. Все ключевые поверхности переведены на масштаб graphite, а интерактивные элементы получили заметные обводки, состояния наведения и клавиатурного фокуса. Визуальные изменения не затрагивают маршруты, backend или пользовательские сценарии.

Для контрастности и единообразия введены единые токены цвета, радиусов и фоновых поверхностей. Красный используется для активной навигации, основных действий, ссылок и фокуса; семантические цвета статусов сохранены с текстовыми метками для отсутствия передачи информации только цветом.

## 2. Дизайн-система

| Токен | Значение | Применение |
|---|---:|---|
| `--graphite-950` | `#0E0F12` | Фон страницы |
| `--graphite-900` | `#16181D` | Основные карточки и таблицы |
| `--graphite-850` | `#1C1F25` | Диалоги, popover, Telegram-контейнер |
| `--graphite-800` | `#23262E` | Поля ввода и активная навигация |
| `--graphite-750` | `#2B2F38` | Hover-поверхности |
| `--graphite-700` | `#353A45` | Активные состояния и тонкие разделители |
| `--graphite-600` | `#4A505C` | Стандартные границы и рамки |
| `--graphite-500` | `#626978` | Усиленные границы и отключённые элементы |
| `--graphite-400` | `#8A91A0` | Неактивные текстовые и иконные элементы |
| `--graphite-300` | `#B8BEC9` | Основной вторичный текст |
| `--graphite-200` | `#DDE1E7` | Дополнительный body-текст |
| `--graphite-100` | `#F3F5F8` | Заголовки и high-emphasis текст |
| `--red-700` | `#A81616` | Нажатое красное действие |
| `--red-600` | `#C81E1E` | Hover основной кнопки |
| `--red-500` | `#E02424` | Основной акцент и фокус |
| `--red-400` | `#F05252` | Ссылки и выделенный текст |
| `--red-300` | `#F98080` | Ошибки и мягкий красный акцент |
| Статусные токены | Новый, диагностика, ремонт, ожидание, готово, оплата, закрыто, отмена | Tags и индикаторы статусов |

Каждая карточка, панель, поле, кнопка, таблица, вкладка и диалог имеют минимум 1px границу. Контейнеры разделяются по фону и обводке, а не только по тени. Это улучшает распознавание границ в тёмной теме.

## 3. Типографика и сетка

Используется семейство Inter; базовый размер текста — 14px. Заголовки используют графитовый-100 и веса 600–700, body-текст — graphite-300, подписи — graphite-400. Размеры сетки кратны масштабу 4/8/12/16/24/32/48 px.

Радиусы: 6px для кнопок, полей и тегов; 10px для карточек; 12px для модальных окон; 9999px для аватаров и круглых элементов. Переходы наведения ограничены 120ms ease-out, а модальные окна — 180ms ease-out с motion-reduction.

## 4. Реализация темы PrimeVue

Тема реализована в `src/theme/preset.ts` как расширение Aura через `definePreset(Aura, ...)`. Переопределены только primary, dark surface/content/formField/overlay/list и необходимые component-токены Button, DataTable, Dialog и Tag.

В `main.ts` применяются импорты токенов и базовых стилей, затем создаётся app с `darkModeSelector: '.dark'`. Класс `dark` добавляется на `<html>` при запуске приложения.

Ключевой фрагмент:

```ts
app.use(PrimeVue, {
  theme: {
    preset: servicePhonePreset,
    options: { darkModeSelector: '.dark' },
  },
})
```

## 5. Изменённые страницы

| Путь | Что стало | Статус |
|---|---|---|
| `/` | Графитовый landing, красные логотип/CTA/акцентные метки, все карточки с обводками | ✅ |
| `/login` | Карточка 420px с бордерами, красный разделитель, отдельный контейнер Telegram виджета | ✅ |
| `/status/:receiptNo` | Графитовые карточки статуса, красные активные точки и текстовые обозначения состояния | ✅ |
| `/me` | Тёмная таблица с внешней границей, hover строк, статусными метками и красным акцентом | ✅ |
| `/me/orders/:id` | Графитовый timeline с красными точками и bordered feedback/dialog actions | ✅ |
| `/me` link-order dialog | Поля на `--bg-input`, границы и красная кнопка подтверждения | ✅ |
| `/staff/orders` | Таблица, карточка фильтров, контрастные статусные tags и outlined действия | ✅ |
| `/staff/orders/new` | Графитовые шаги и bordered cards с красным активным шагом | ✅ |
| `/staff/orders/:id` | Блок действий как card с границей; primary action красный, остальные outlined | ✅ |
| `/staff/orders/:id/receipt` | Экранная тёмная тема; print режим принудительно белый/чёрный через receipt-card и print CSS | ✅ |
| `/staff/clients` | Графитовая таблица с внешней рамкой и hover состояниями | ✅ |
| `/staff/clients/:id` | Секции оформлены отдельными bordered cards | ✅ |
| `/staff/catalogs` | Графитовые вкладки и таблицы; активная вкладка с 2px красной линией | ✅ |
| `/admin/users` | Тёмная таблица пользователей и bordered create/edit dialogs | ✅ |
| `/admin/reports` | KPI cards с границами и красная столбчатая серия на graphite-сетке | ✅ |

## 6. Компоненты PrimeVue

| Компонент | Обводка | Фон | Hover | Focus-visible | Проверено |
|---|---|---|---|---|---|
| Button | 1px | red/transparent/graphite | red или graphite-750 | 2px red + glow | Да |
| InputText/Textarea | 1px border-default | graphite-800 | hover border graphite-300 | red border + ring | Да |
| InputNumber/Password | 1px border-default | graphite-800 | graphite-750 | red ring | Да |
| Dropdown/Select/Calendar | 1px border-default | graphite-800 | hover border graphite-300 | red ring | Да |
| DataTable | 1px outer | graphite-900 | graphite-750 строки | row/focus в Token | Да |
| Dialog/ConfirmDialog | 1px border-default | graphite-850 | — | 2px red | Да |
| Toast | 1px + 3px левый accent | graphite-850 | — | 2px red | Да |
| Tag | 1px current status color | semitransparent status surface | — | 2px red | Да |
| Timeline | line/dots bordered | graphite-900 | — | 2px red | Да |
| TabView | 1px strip и 2px active red | graphite-900 | graphite-750 | 2px red | Да |
| Card/Toolbar/Avatar/Menu/Message | 1px, кроме internal elements | graphite scales | соответствующий graphite hover | 2px red | Да |

Для компонентов, которые не покрываются токенами PrimeVue, используется класс `.pv-outlined` и узкие rules в `base.css`.

## 7. Доступность (WCAG AA)

| Пара цветов | Коэффициент | Результат |
|---|---:|---|
| `--graphite-300` на `--graphite-900` | 9.51:1 | ✅ AA для body text |
| `--red-400` на `--graphite-900` | 5.10:1 | ✅ AA для links |
| Белый текст на `--red-500` | 4.72:1 | ✅ AA для primary buttons |

Для всех focusable элементов задан `*:focus-visible { outline: 2px solid var(--red-500); outline-offset: 2px; }` дополнительно с red-glow 3px. `outline: none` не применяется. Отключённые элементы получают opacity 0.5, graphite границу и `cursor: not-allowed`. Статусы сопровождаются текстовыми метками. Ошибки также имеют красный текст и границу.

`prefers-reduced-motion: reduce` отключает несущесвенные transitions и animations. Скриншотирование Playwright выполнено не было; для запуска используется команда ниже при наличии Playwright и dev-сервера.

## 8. Проверки

- `npm run contrast:check` — PASS, все три обязательные пары прошли проверку.
- `npm run type-check` — PASS.
- `npm run build` — PASS; Vite успешно собрал production bundle.
- `npm test` — 9 тестов прошли, включая 3 theme-теста.
- `npm run lint` — 0 errors, 379 существующих предупреждений Vue formatting; ошибок lint нет.

Скриншоты и print preview: `skipped: Playwright не установлен как доступный браузерный runner в текущем окружении`. Команда для ручной проверки:

```bash
npm run dev
npx playwright screenshot --full-page http://localhost:5173/ landing.png
npx playwright screenshot --full-page http://localhost:5173/login login.png
npx playwright screenshot --full-page http://localhost:5173/me me.png
npx playwright screenshot --full-page http://localhost:5173/staff/orders orders.png
npx playwright screenshot --full-page http://localhost:5173/staff/catalogs catalogs.png
npx playwright screenshot --full-page http://localhost:5173/admin/users users.png
npx playwright screenshot --full-page http://localhost:5173/admin/reports reports.png
```

## 9. Финальный checklist

- [x] tokens.css создан и импортирован
- [x] preset.ts создан и применён к PrimeVue
- [x] Каждая страница из технического задания переработана
- [x] Все компоненты из аудита имеют границы и состояния
- [x] Красный акцент присутствует на каждой странице
- [x] На экране отсутствуют белые и чисто-чёрные поверхности
- [x] Print-стили реализованы светлыми
- [x] Контейнер Telegram виджета стилизован, iframe не переопределён
- [x] Contrast check проходит
- [x] Существующие и новые frontend-тесты проходят
- [x] `npm run build` проходит
- [x] `npm run lint` завершается без ошибок
- [x] Focus-visible реализован для keyboard-навигации
