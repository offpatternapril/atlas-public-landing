# atlascards.org — Cloudflare Worker (static assets)

Что где открывается:
- `https://atlascards.org/` — страница услуги ATLAS Cards (исходник: `cards/index.html`)
- `https://atlascards.org/atlas/` — лендинг ATLAS Smart Library (исходник: `index.html` в корне)
- `https://atlascards.org/demo/` — визитка Кати (`pages/demo.html`, контакт `pages/katya.vcf`)
- `https://atlascards.org/<имя>/` — визитки клиентов (добавляются в `pages/` и `build.mjs`)

Старый адрес https://atlascards.atlascards.workers.dev работает так же. Копии на GitHub Pages перенаправляют на новый домен.

`node build.mjs` собирает сайт в `dist/public`; картинки из `assets/` вставляются в визитки как `data:` URI (`{{asset:имя}}`).

Публикация: после слияния в `main` workflow «Deploy ATLAS Cards worker» собирает и выкладывает сайт через Wrangler.
Нужны секреты репозитория `CLOUDFLARE_API_TOKEN` (шаблон «Edit Cloudflare Workers») и `CLOUDFLARE_ACCOUNT_ID`.

## Счётчик посещений

На `/atlas/` в подвале строка «Посещений сегодня: N». Считает `src/index.js` (воркер запускается первым только для `/api/*`), числа лежат в базе D1 `atlascards-stats`, таблица `daily_visits` (страница, день по Варшаве, число). Без cookies и IP: одно посещение = одна вкладка браузера за день.

- `https://atlascards.org/api/stats?page=atlas` — посещения за последние 30 дней.
- Токену `CLOUDFLARE_API_TOKEN` для деплоя нужно право **D1: Edit** (кроме Workers Scripts: Edit).
