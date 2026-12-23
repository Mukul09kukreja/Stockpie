<div align="center">

# 📈 StockPie

### An Indian stock market simulator — learn trading with ₹10,00,000 of virtual cash, not real money.

Buy and sell supported NSE stocks at Yahoo Finance prices, track your portfolio,
and see exactly how gains, losses and FIFO selling work.

![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)
![Python](https://img.shields.io/badge/yfinance-Yahoo%20Finance-3776AB?logo=python&logoColor=white)
![Tests](https://img.shields.io/badge/tests-17%20passing-brightgreen)

![StockPie home page](docs/screenshots/home.jpg)

</div>

> **No real money, ever.** StockPie never talks to a broker and never places
> real orders. Every account starts with ₹10 lakh of virtual cash. Prices come
> from Yahoo Finance through [`yfinance`](https://github.com/ranaroussi/yfinance)
> and can be delayed. Nothing here is investment advice.

---

## ✨ Features

- **Virtual trading** — buy/sell 11 supported NSE stocks (Reliance, TCS, Infosys,
  HDFC Bank, ICICI Bank, Axis Bank, TMPV, TMCV, SBI, Wipro, ITC) with ₹10,00,000
  starting cash.
- **Live-ish quotes** — 5-minute candles fetched in one batch every 3 minutes,
  pushed to open pages over Server-Sent Events, with quote time shown in IST.
- **Honest stale-price protection** — trading pauses automatically when a quote
  is older than 15 minutes (nights, weekends, feed outages), instead of letting
  you trade at a price that no longer exists.
- **Real portfolio accounting** — cash, invested amount, current value,
  unrealized gain/loss, and realized gain/loss calculated with **FIFO**
  (oldest shares sell first). Money is handled in integer paise, so there are
  no floating-point paisa errors.
- **Safe trade retries** — every trade carries an `Idempotency-Key`; if your
  connection drops mid-trade, retrying can never buy twice. Concurrent trades
  are protected with optimistic concurrency control.
- **Accounts done properly** — bcrypt password hashes, persistent MongoDB
  sessions, CSRF tokens on every POST, security headers (CSP included), and
  login rate-limiting that doesn't lock out a whole campus sharing one Wi-Fi IP.
- **Learn as you go** — market overview, top movers, searchable/sortable market
  table, a wealth calculator, and sample educational articles.
- **Responsive** — works on phone, tablet and desktop, with keyboard-accessible
  tables, dialogs and navigation.

## 📸 Screenshots

| Markets | Portfolio |
| --- | --- |
| ![Markets page](docs/screenshots/markets.jpg) | ![Portfolio page](docs/screenshots/portfolio.jpg) |

| Market overview | Sign in |
| --- | --- |
| ![Market overview](docs/screenshots/market-overview.jpg) | ![Sign-in page](docs/screenshots/sign-in.jpg) |

<p align="center">
  <img src="docs/screenshots/home-mobile.jpg" alt="StockPie on mobile" width="300">
</p>

<sub>Screenshots from a local demo run on 23 Dec 2026 with a seeded demo account.
Prices shown are the real last Yahoo Finance closes from that run; holdings are illustrative.</sub>

## 🧰 Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | Plain HTML, CSS and JavaScript (no framework, no build step) |
| Backend | Node.js 22+, Express 5 |
| Database | MongoDB via Mongoose (accounts, holdings, trades, sessions) |
| Market data | Python + `yfinance` + `pandas`, called by the Node server |
| Auth | bcryptjs hashes, express-session with a MongoDB session store |
| Tests | Built-in Node test runner (`node --test`) |

## 🏗️ How it works

```mermaid
flowchart LR
    Browser["Browser<br/>HTML/CSS/JS"] -->|pages + JSON API| Express["Express server"]
    Express -->|accounts, holdings,<br/>trades, sessions| Mongo[(MongoDB)]
    Express -->|every 3 min| Python["Python helper<br/>yfinance"]
    Python -->|5-min candles| Yahoo["Yahoo Finance"]
    Express -->|live quote stream, SSE| Browser
```

Backend request flow: **router → middleware → controller → service/model → response**.

| Folder | Responsibility |
| --- | --- |
| `server/routers` | URL declarations and handler connections |
| `server/controllers` | Request validation and responses |
| `server/middleware` | Security headers, sessions, CSRF, account checks, rate limits, errors |
| `server/models` | MongoDB account schema |
| `server/services` | Quote fetching, trading (FIFO) and portfolio calculations |
| `server/storage` | Persistent session storage |
| `server/data` | Supported stocks |
| `server/helpers` | Python quote helper (`yahoo_prices.py`) |
| `server/partials` | Shared header and footer |
| `client/js/shared` | Browser API client, navigation, preferences, shared UI helpers |
| `client/js/pages` | Scripts for individual pages and home-page widgets |
| `client/js/data` | Illustrative charts and educational article data |
| `test` | Unit tests for trading, portfolio math and the stock catalog |
| `docs` | Design link and README screenshots |

For a backend issue, start with the matching router and follow its named
controller handler. Check services for calculation or feed issues, and
middleware for access or session issues. For a browser issue, start with the
corresponding page script.

## 🚀 Getting started

### Prerequisites

- **Node.js 22+** — <https://nodejs.org>
- **Python 3.9+** — <https://www.python.org> (used only to fetch quotes)
- **MongoDB** — a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster,
  or a local MongoDB install

### 1. Clone and install

```bash
git clone https://github.com/Mukul09kukreja/Stockpie.git
cd Stockpie
npm install
```

### 2. Configure environment

Copy `.env.example` to `.env`:

```bash
cp .env.example .env        # macOS / Linux
copy .env.example .env      # Windows (cmd)
```

Then edit `.env`:

| Variable | Required | What it is |
| --- | --- | --- |
| `MONGODB_URI` | ✅ | MongoDB connection string, e.g. `mongodb+srv://user:pass@cluster.mongodb.net/stockpie` |
| `MONGODB_DB_NAME` | — | Database name (defaults to the one in the URI) |
| `SESSION_SECRET` | ✅ in production | Random secret, at least 32 characters. Generate: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `PORT` | — | Website port (default `3000`) |
| `NODE_ENV` | — | `development` or `production` (secure cookies + trust proxy) |
| `YFINANCE_PYTHON` | — | Python executable name/path if it isn't `python` (Windows) or `python3` |

### 3. Install the quote fetcher

```bash
python -m pip install -r requirements.txt     # Windows
python3 -m pip install -r requirements.txt    # macOS / Linux
```

### 4. Run

```bash
npm run dev     # auto-restarts on changes (development)
# or
npm start       # plain run
```

Open <http://localhost:3000>, create an account, and start trading.
Trading is only enabled while quotes are fresh (Indian market hours);
outside market hours you can still browse prices and your portfolio.

### 5. Test

```bash
npm test
```

17 unit tests cover buying, FIFO selling, realized gains, idempotent retries,
legacy-account migration, renamed tickers, portfolio totals and quote staleness.

## 🔌 API

All responses are JSON. Errors look like `{ "error": "message" }`.

| Method | Route | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | — | Database + market-feed status |
| `GET` | `/api/quotes` | — | Current supported NSE quotes |
| `GET` | `/api/market/stream` | — | Server-Sent Events stream of quote updates |
| `GET` | `/api/session` | — | Current user (or `null`) + CSRF token |
| `POST` | `/api/signup` | — | `{ "username": "alex_123", "password": "at-least-8-chars" }` |
| `POST` | `/api/signin` | — | Same fields as signup |
| `POST` | `/api/signout` | ✅ | Destroy the session |
| `GET` | `/api/portfolio` | ✅ | Holdings, cash, gains, latest 50 trades |
| `POST` | `/api/portfolio/buy` | ✅ | `{ "symbol": "RELIANCE", "quantity": 2 }` |
| `POST` | `/api/portfolio/sell` | ✅ | `{ "symbol": "RELIANCE", "quantity": 2 }` |

Rules worth knowing:

- **CSRF:** before any `POST`, call `GET /api/session` and send its `csrf`
  value in the `X-CSRF-Token` header.
- **Idempotency:** trade requests also require an `Idempotency-Key` header
  (a UUID). Reuse the same key when retrying the same trade — a confirmed
  trade will never execute twice.
- **Limits:** quantity 1–100,000 per trade; up to 10,000 trades per demo
  account; portfolio responses show the latest 50 trades plus `tradeCount`.
- **Auth rate limit:** 10 failed attempts per minute per IP + username
  (successful logins don't count), plus a 100/minute per-IP ceiling.
- **Stale quotes:** if a quote is older than 15 minutes, or the last
  successful fetch is older than 4 minutes, trades return `422` and pause.

## 🛠️ Troubleshooting

| Symptom | Likely cause & fix |
| --- | --- |
| `MONGODB_URI is missing from .env` | You didn't copy `.env.example` to `.env`, or the URI line is empty. |
| `MongoDB connection failed` | Wrong password in the URI, or your IP isn't allowed in Atlas → Network Access. |
| “Market data setup needed” in the feed status | Run `python -m pip install -r requirements.txt` with the same Python the server uses (see `YFINANCE_PYTHON`). |
| “Python is unavailable” | Install Python, or set `YFINANCE_PYTHON` to its full path in `.env`. |
| Prices show but trading is paused | Normal outside market hours — quotes older than 15 minutes can't be traded. Try again when the NSE is open (9:15–15:30 IST, Mon–Fri). |
| `SESSION_SECRET must be at least 32 characters` | Set a longer random secret in `.env` (command in the table above). |

## 🗺️ Roadmap

- [ ] Per-stock price chart (history from the same Yahoo feed)
- [ ] Watchlist and price alerts
- [ ] Portfolio reset button and trade-history export (CSV)
- [ ] More NSE stocks / Nifty 50 coverage
- [ ] Password reset
- [ ] Deploy a public demo

## 🙏 Credits

- Market data: [Yahoo Finance](https://finance.yahoo.com) via
  [`yfinance`](https://github.com/ranaroussi/yfinance). Review Yahoo's terms
  before using the feed beyond a personal or educational project.
- Photos: Unsplash; city video: Natalya Rostun / Pexels.
  Full details in [`client/assets/CREDITS.md`](client/assets/CREDITS.md).
- Original design: [Figma](docs/design.md).

## ⚠️ Disclaimer

StockPie is a student project built for learning. It is not a broker, does not
hold client money, does not execute real orders, and nothing in it is
investment advice. Real investing involves risk, including loss of principal.
