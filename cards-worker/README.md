# ATLAS Cards — Cloudflare Worker

Исходники воркера `atlascards` (визитка https://atlascards.org/demo/ (and the old workers.dev address)).

- `pages/` — страницы (`demo.html`, `bip-boltalka.html`, `index.html`) и контакт `katya.vcf`.
- `assets/` — картинки и шрифты; при сборке вставляются в страницы как `data:` URI (`{{asset:имя}}`).
- `node build.mjs` собирает `dist/worker.js`.

Публикация: после слияния в `main` workflow «Deploy ATLAS Cards worker» собирает и выкладывает воркер через Wrangler.
Нужны секреты репозитория `CLOUDFLARE_API_TOKEN` (шаблон «Edit Cloudflare Workers») и `CLOUDFLARE_ACCOUNT_ID`.
