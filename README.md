# strapi-api

A minimal [Strapi 5](https://strapi.io) API, built as one half of a two-repo Railway project (the other half is [`nextjs-ui`](https://github.com/omawhite/nextjs-ui)).

- Two content types: **Article** (`title`, `slug`, `summary`, `body`, `tags`) and **Tag** (`name`, `slug`), with a many-to-many relation between them. Fetch an article's tags with `?populate=tags`.
- On startup, `src/index.ts` grants the **Public** role `find` and `findOne` on articles and tags, so the UI can read `GET /api/articles?populate=tags` without a token. It seeds two sample articles if the articles table is empty, and a few sample tags (attached to those articles) if the tags table is empty.
- Uses **SQLite** locally and **Postgres** whenever `DATABASE_URL` is set.

## Run locally

```bash
cp .env.example .env   # then replace the secret placeholders
npm install
npm run develop        # http://localhost:1337/admin, API at http://localhost:1337/api/articles
```

## Environment variables

| Variable | Required | Notes |
| --- | --- | --- |
| `APP_KEYS` | yes | Comma-separated list of random strings |
| `API_TOKEN_SALT`, `ADMIN_JWT_SECRET`, `TRANSFER_TOKEN_SALT`, `JWT_SECRET`, `ENCRYPTION_KEY` | yes | Random strings (`openssl rand -base64 32`) |
| `DATABASE_URL` | in production | Postgres connection string. When set, Postgres is used; otherwise SQLite |
| `DATABASE_SSL` | no | `true` if your Postgres needs SSL (not needed over Railway's private network) |
| `PORT` / `HOST` | no | Railway sets `PORT`; defaults are `1337` / `0.0.0.0` |
| `SEED_SAMPLE_DATA` | no | `false` to skip seeding sample articles |

## Deploy on Railway

1. Add a **Postgres** database to the project.
2. Add a service from this repo. `railway.json` sets the build (`npm run build`), start (`npm run start`) and health check (`/_health`).
3. Set the secret variables above, plus `DATABASE_URL=${{Postgres.DATABASE_URL}}`.
4. Generate a public domain, open `/admin` and create the first admin user.

Note that SQLite data on Railway is lost on each deploy unless you attach a volume, so use Postgres there.
