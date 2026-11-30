# Appointment Doctor API

REST API записи на приём к врачу: регистрация пациента по телефону, добавление врача и его свободных слотов, бронирование слота, напоминания в лог.

Ранний учебный проект, написан в марте 2023 года (по датам коммитов; `package.json` называет его `training-doctor-api-on-typescript`). Автор — Олег ([Oleg4311](https://github.com/Oleg4311)), full-stack разработчик. Доработки ноября 2026 года (исправление ошибок, тесты, CI, README) сделаны с помощью Claude Code; состояние до них отмечено тегом `original`.

## Стек

TypeScript 4, Express 4, MongoDB (Mongoose 5), cron, winston, Jest + Supertest.

## Запуск

Нужны Node.js 20 и MongoDB (например, `docker run -d -p 127.0.0.1:27017:27017 mongo:6`).

```bash
cp .env.example .env
npm ci          # после установки сразу выполняется сборка (tsc)
npm start       # или npm run dev
```

| Переменная | Назначение |
|------------|------------|
| `DB`       | строка подключения MongoDB |
| `PORT`     | порт API (по умолчанию 5000) |

## API

| Метод | Путь | Тело запроса |
|-------|------|--------------|
| POST | `/user` | `{ "name", "phone" }`, телефон `+7XXXXXXXXXX` или `+380XXXXXXXXX` |
| POST | `/doctor` | `{ "name", "spec", "clinikAdress"?, "slots": ["2030-01-31 10:00"] }` |
| PUT | `/doctor/add-date` | `{ "doctor_id", "dateTime": ["2030-01-31 11:00"] }` |
| POST | `/appointment` | `{ "user_id", "doctor_id", "slot": "2030-01-31 10:00" }` |

Идентификатор врача возвращает `POST /doctor`. Идентификатор пользователя API не возвращает, его можно взять только из базы.

Напоминания пишутся в `logs/info.log` за сутки и за полтора часа до приёма (SMS и почты нет). Раз в 6 часов прошедшие слоты удаляются, записи о бронировании удаляет TTL-индекс MongoDB через 30 минут после приёма.

## Тесты

Интеграционные тесты пишут в базу из переменной `DB`: указывайте только отдельную тестовую базу.

```bash
DB=mongodb://127.0.0.1:27017/appointment_doctor_test npm test
npm run lint
```

CI (GitHub Actions) выполняет сборку, линт и тесты с MongoDB 6.

## Ограничения

- Нет авторизации, любой может создавать врачей и записи.
- Напоминания живут в памяти процесса и теряются при перезапуске.
- Время слотов интерпретируется в часовом поясе сервера.
- Нет эндпоинтов чтения, отмены и удаления.
- Стек 2021–2023 годов (Mongoose 5, Jest 26, ESLint 7) не обновлялся; `npm audit` сообщает об уязвимостях.
- `Procfile` оставлен от прежней схемы деплоя; действующего деплоя проверено не было.

## English

Early training project (March 2023): a doctor appointment REST API on Express, TypeScript and MongoDB. Run MongoDB, copy `.env.example` to `.env`, then `npm ci && npm start`. Tests need a dedicated database in `DB`. No authentication, no read or cancel endpoints, in-memory reminders, dated dependencies. Polish was done with Claude Code; the original state is tagged `original`.
