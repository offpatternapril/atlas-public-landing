# atlascards.org — Cloudflare Worker (static assets)

Что где открывается:
- `https://atlascards.org/` — страница услуги ATLAS Cards (исходник: `cards/index.html`)
- `https://atlascards.org/atlas/` — лендинг ATLAS Smart Library (исходник: `index.html` в корне)
- `https://atlascards.org/demo/` — визитка Кати (`pages/demo.html`, контакт `pages/katya.vcf`)
- `https://atlascards.org/v/<адрес>` — бесплатные визитки, которые мастера собирают сами (данные и страница с сервера каталога, `src/index.js`; блок в каталоге — `masters.mjs`). Пока на сервере не включено `ATLAS_SELF_CARDS=1`, адреса отвечают 404, а блок и кнопки скрыты
- `https://atlascards.org/<имя>/` — визитки клиентов (добавляются в `pages/` и `build.mjs`)

Старый адрес https://atlascards.atlascards.workers.dev работает так же. Копии на GitHub Pages перенаправляют на новый домен.

`node build.mjs` собирает сайт в `dist/public`; картинки из `assets/` вставляются в визитки как `data:` URI (`{{asset:имя}}`).

Публикация: после слияния в `main` workflow «Deploy ATLAS Cards worker» собирает и выкладывает сайт через Wrangler.
Нужны секреты репозитория `CLOUDFLARE_API_TOKEN` (шаблон «Edit Cloudflare Workers») и `CLOUDFLARE_ACCOUNT_ID`.

## Рекламные баннеры в открытом каталоге

На главной странице каталога (`/atlas/catalog/` и её версии на других языках) показываются те же баннеры, что и в Telegram: до 5, два и больше листаются сами каждые 6 секунд (`banners.mjs`). Меняются они только в админ-панели в Telegram, пересобирать сайт не нужно. Список отдаёт `/api/banners`, картинки — `/api/banner-image/<место>`: браузер посетителя не обращается к стороннему хостингу картинок. Переходы считаются вместе с Telegram в том же счётчике.

## Число читателей на /atlas/

На лендинге (третий чип), в подвале веб-каталога и в Telegram показывается одна и та же округлённая надпись: «Более 900 читателей». Страница берёт сотню с `https://atlascards.org/api/readers` (`{"over": 900}`); воркер (`src/index.js`) получает число читателей без роботов с сервера каталога `/public/readers.json`, округляет вниз и кэширует на 10 минут. Если число недоступно, на лендинге остаётся текст «Более 900 читателей», а в подвале каталога надписи нет.
