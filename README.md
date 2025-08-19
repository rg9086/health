# Minimal Node API (Express + pg) for Supabase & Render

## 0) What you get
- Minimal API with two endpoints:
  - `GET /health`
  - `GET /items?offset=0&limit=20`
  - `POST /items` with upsert by `url`
- Works with Supabase Postgres (or Neon).

## 1) Create DB on Supabase
1. Create a new Supabase project.
2. In **SQL Editor**, run:
   ```sql
   create table if not exists items (
     id serial primary key,
     title text not null,
     url text not null unique,
     content text not null,
     scraped_at timestamptz default now(),
     created_at timestamptz default now()
   );
   ```
3. Copy the **Connection string** (postgresql).

## 2) Local test (optional)
Create a `.env` (optional) or export `DATABASE_URL`:
```
export DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DB?sslmode=require"
```
Install & run:
```
npm install
npm start
# http://localhost:3000/health
```

## 3) Deploy to Render
1. Push this folder to GitHub.
2. On Render: **New > Web Service** -> connect repo.
3. Build Command: `npm install`
4. Start Command: `npm start`
5. Add Environment Variable: `DATABASE_URL` = your Supabase connection string.
6. Deploy and open: `https://<your-service>.onrender.com/health`

## 4) Test
Insert:
```
curl -X POST https://<your-service>.onrender.com/items \
  -H "Content-Type: application/json" \
  -d '{ "title": "hello", "url":"https://example.com/1", "content":"sample" }'
```
List:
```
curl 'https://<your-service>.onrender.com/items?limit=10&offset=0'
```

## 5) From your crawler
POST parsed data to the `/items` endpoint with JSON body:
```js
await fetch('https://<your-service>.onrender.com/items', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    title,
    url,
    content,
    scrapedAt: new Date().toISOString() // optional
  })
});
```

## Notes
- CORS is open (*) for simplicity. Tighten `origin` to your app domain later.
- Never expose `DATABASE_URL` to clients (Android). Keep it on server only.
- Render free instances may sleep when idle; first request can be slower.
