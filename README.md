<div align="center">

# 🧠 AI Bloomberg

### Real-Time AI & Web3 News Dashboard

*Bloomberg Terminal data density × Stripe/Linear design quality*

![React](https://img.shields.io/badge/React_19-61DAFB?style=flat&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite_8-646CFF?style=flat&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_3-06B6D4?style=flat&logo=tailwindcss&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)
![Security](https://img.shields.io/badge/Security-Hardened-orange)

[![Live Demo](https://img.shields.io/badge/Demo-Live-00D4AA?style=for-the-badge)](https://github.com/SNNN-011/ai-bloomberg#quick-start)
[![GitHub Stars](https://img.shields.io/github/stars/SNNN-011/ai-bloomberg?style=for-the-badge&logo=github)](https://github.com/SNNN-011/ai-bloomberg)

<br/>

<img src="https://via.placeholder.com/800x450/0f172a/00D4AA?text=AI+Bloomberg+Dashboard" alt="AI Bloomberg Dashboard" width="800" />

</div>

---

## ✨ Features

### 📰 News Intelligence
- **Real-time AI & Web3 news** from 20+ trusted sources (Hacker News, ArXiv, Google News, CoinDesk)
- **Smart search** with instant filtering across all sources
- **Article summarization** via r.jina.ai reader
- **Bookmarks & reading history** with local persistence
- **News sentiment analysis** for AI companies

### 📊 Market Data
- **Live crypto prices** — BTC, ETH, SOL, and 15+ tokens (CoinGecko/CoinCap)
- **Scrolling market ticker** with real-time updates
- **USD/IDR exchange rate** display
- **DeFi TVL tracking** via DefiLlama
- **Trending tokens & protocols** in sidebar

### 🤖 AI-Powered
- **HuggingFace trending models** — track the latest AI releases
- **AI Model Comparison** — benchmark scores side-by-side
- **GitHub Trending** — AI-prioritized repo discovery with smart scoring
- **AI Agent Tracker** — monitor autonomous agent developments
- **Free API Key directory** — discover free AI API endpoints

### 🎬 YouTube Player
- **Floating mini-player** with drag support
- **YouTube search** via Piped/Invidious/Jina fallback chain
- **AI & Web3 channel presets** (Two Minute Papers, Coin Bureau, Fireship)
- **Custom stream bookmarks** with localStorage persistence
- **Mini-player mode** — keep watching while browsing

### 🔒 Security
- **CSP headers** with strict domain allowlists
- **Input sanitization** for all user inputs and API responses
- **safeFetch** — HTTPS enforcement, hostname allowlist, no credential leakage
- **Rate limiting** — token bucket per domain to prevent API abuse
- **SRI** for external scripts (YouTube IFrame API)
- **localStorage encryption** for sensitive data (bookmarks, history)
- **Error boundaries** — 12 widgets protected with graceful fallbacks

### 🎨 Design
- **Dark mode** primary (slate-950 + cyan-500 accents)
- **Light mode** support with smooth toggle
- **Glass morphism** effects with backdrop blur
- **Micro-interactions** — flash on price change, staggered animations
- **Responsive** — works beautifully on mobile, tablet, and desktop
- **Typography system** — Inter for UI, JetBrains Mono for data

---

## 🚀 Quick Start

```bash
# Clone
git clone https://github.com/SNNN-011/ai-bloomberg.git
cd ai-bloomberg

# Install
npm install

# Run dev server
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## 📁 Project Structure

```
ai-bloomberg/
├── public/
├── src/
│   ├── components/          # React components (30+)
│   │   ├── Header.jsx       # Top bar with clock, settings, theme toggle
│   │   ├── Ticker.jsx       # Scrolling market ticker
│   │   ├── NewsFeed.jsx     # Main news grid
│   │   ├── NewsDetailModal.jsx  # Article reader with summary
│   │   ├── LeftSidebar.jsx  # Categories, market data, bookmarks
│   │   ├── TrendingTerminal.jsx  # GitHub trending (right sidebar)
│   │   ├── YouTubePlayer.jsx    # Floating YouTube player
│   │   ├── ModelComparison.jsx  # AI model benchmarks
│   │   ├── HFTrendingModels.jsx # HuggingFace trending
│   │   └── ...
│   ├── hooks/               # Custom React hooks
│   │   ├── useNews.js       # News fetching + filtering
│   │   ├── useMarketData.js # Crypto + stock prices
│   │   ├── useTickerData.js # Ticker feed
│   │   └── ...
│   ├── utils/               # Utilities
│   │   ├── search.js        # Multi-source news search
│   │   ├── fetch.js         # Retry, CORS proxy, Jina reader
│   │   ├── safeFetch.js     # Security-hardened fetch
│   │   ├── rateLimit.js     # Token bucket rate limiter
│   │   ├── sanitize.js      # Input/output sanitization
│   │   └── youtube.js       # YouTube search (Piped/Invidious/Jina)
│   ├── lib/                 # Shared constants & modules
│   └── App.jsx              # Main app shell
├── SECURITY.md              # Security documentation
├── AGENTS.md                # AI agent instructions
└── package.json
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | React 19 + Vite 8 |
| **Styling** | Tailwind CSS 3 + custom design tokens |
| **Fonts** | Inter (UI) + JetBrains Mono (data) |
| **State** | React hooks + localStorage persistence |
| **APIs** | CoinGecko, HN Algolia, ArXiv, GitHub, HuggingFace, Piped, Invidious |
| **Security** | CSP, SRI, safeFetch, rate limiting, input sanitization |
| **Build** | Vite 8 (Rolldown) — fast HMR, tree-shaking |

---

## 🔐 Security

AI Bloomberg takes security seriously. See [SECURITY.md](SECURITY.md) for full details.

| Layer | Protection |
|-------|-----------|
| **Input** | sanitizeQuery() — trim, length limit, control char strip |
| **Fetch** | safeFetch() — HTTPS, hostname allowlist, no credentials |
| **Rate Limit** | Token bucket per domain (CoinGecko: 10/min, ArXiv: 3/min) |
| **Response** | ensureArray(), validateCacheShape() — graceful on bad data |
| **Storage** | Base64 encoding for bookmarks/history, quota management |
| **Headers** | CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy |
| **Scripts** | SRI hash on YouTube IFrame API with fallback |

---

## 📡 Data Sources

| Tier | Sources | Type |
|------|---------|------|
| 🟢 **Tier 1** | Hacker News, ArXiv, GitHub, HuggingFace, CoinGecko | Direct API |
| 🔵 **Tier 2** | MIT Tech Review, TechCrunch, The Verge, Ars Technica | Verified RSS |
| 🟡 **Tier 3** | Google News, Reddit | Via proxy |
| 🔴 **Fallback** | r.jina.ai reader, CORS proxies | Degraded mode |

---

## 🤖 AI Agent System

AI Bloomberg was built using a **6-agent autonomous system**:

| Agent | Role | Schedule |
|-------|------|----------|
| **Worker** | Code implementation | Every 5m |
| **Reviewer** | Code review & quality | Every 10m |
| **Auditor** | Proactive code audit | Every 15m |
| **Monitor** | Bug detection & auto-fix | Every 10m |
| **Reporter** | Progress reports | Every 30m |
| **Compress** | State cleanup | Every 30m |

All agents use **mimocomb** model via custom provider, with caveman mode for token efficiency.

---

## 🎯 Roadmap

- [ ] AI Chat Assistant (in-dashboard)
- [ ] Smart article search with natural language
- [ ] Portfolio tracker for crypto holdings
- [ ] Push notifications for breaking AI news
- [ ] Multi-language support (Indonesian, English)
- [ ] PWA support for mobile install

---

## 📄 License

MIT License — feel free to use, modify, and distribute.

---

<div align="center">

**Built with 🧠 by [SNNN-011](https://github.com/SNNN-011)**

*Powered by AI agents, secured by design, styled with intention.*

</div>
