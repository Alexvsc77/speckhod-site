# СпецХод

Сайт для заказа эвакуаторов и манипуляторов. В репозитории есть каталог, калькулятор, формы заказа и партнёрства, приватное отслеживание и серверный API сайта.

## Запуск на компьютере

Нужны Node.js 24 и PostgreSQL 18. Для пустой локальной базы можно использовать Compose.

```sh
npm ci
export SPECKHOD_LOCAL_DB_PASSWORD="$(openssl rand -hex 24)"
export DATABASE_URL="postgresql://speckhod:$SPECKHOD_LOCAL_DB_PASSWORD@127.0.0.1:54332/speckhod_dev"
docker compose up -d --wait db
export ORDER_RECEIPT_SECRET_HEX="$(openssl rand -hex 32)"
npm run db:generate
npm run db:migrate
ALLOW_DEMO_SEED=true npm run db:seed:dev
ALLOW_DEMO_DATA=true PUBLIC_REQUESTS_ENABLED=true npm run dev
```

Открой [localhost:3000](http://localhost:3000). Локальная база получает демонстрационное согласие, опубликованный публичный прайс и два раздела каталога. Проверяй формы на вымышленных контактах и адресах.

## Подключение к CRM

Веб-сайт и закрытая CRM используют одну рабочую PostgreSQL. При отправке заявки сайт записывает заказ, историю, согласие и событие в очередь одной транзакцией. CRM читает те же записи. Бот открывает CRM по отдельному HTTPS-адресу, а сотрудник входит с учётной записью CRM.

Примени миграции с учётной записью владельца схемы. Для сайта создай отдельную рабочую роль PostgreSQL `speckhod_site` и примени [набор прав](ops/site-db-grants.sql). Подключение рабочего сайта и обработчика CRM направь на одну базу. Обработчик CRM доставляет уведомления из общей очереди. Рабочие тарифы, реквизиты и утверждённое согласие заполняются в CRM перед открытием приёма заявок.

`PUBLIC_REQUESTS_ENABLED` по умолчанию выключен. `PUBLIC_APP_URL` указывает на HTTPS-адрес сайта. Настройки адресов и ключей находятся в [шаблоне окружения](.env.example). Хранить значения следует в секретах сервера. Новый заказ появляется в CRM после фиксации в PostgreSQL.

## Проверки

```sh
npm run db:generate
npm run lint
npm run typecheck
npm run test
npm run build
```

Подсказки и расстояния подключаются отдельно. [Настройка Яндекс Карт](docs/MAPS_SETUP.md)

Шаблон GitHub Actions находится в `ops/github-actions-ci.example.yml`. Для включения проверок размести его в `.github/workflows/ci.yml` с правом изменения workflow.
