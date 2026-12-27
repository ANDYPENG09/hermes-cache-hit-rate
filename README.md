# Hermes Cache Hit Rate

A lightweight dashboard plugin for [Hermes Agent](https://github.com/NousResearch/hermes-agent) that displays the token **cache hit rate** on the Analytics page.

![Card](card.png)

## Features

- ⚡ Shows **Cache Hit Rate** (prompt caching effectiveness) at the top of the Analytics page
- 📊 Cache Read / Uncached Input / Output / Total Prompt token breakdown
- 📈 Last 7 days hit-rate trend chart
- 🔄 Auto-refreshes every 5 minutes
- 🎨 Theme-aware (uses CSS variables — works with light and dark themes)
- 💰 Zero token cost — pure frontend, reads the local analytics API

## Installation

For Hermes versions supporting the [standalone web dashboard plugin SDK](https://github.com/NousResearch/hermes-agent/blob/main/apps/docs/content/en/user-guide/features/extending-the-dashboard.md), install the two runtime files from this checkout. Hermes discovers the manifest under the plugin’s `dashboard/` subdirectory. This extension targets the legacy web dashboard.

```bash
dashboard="${HERMES_HOME:-$HOME/.hermes}/plugins/cache-hit-rate/dashboard"
mkdir -p "$dashboard"
cp manifest.json index.js "$dashboard/"
hermes plugins enable cache-hit-rate
hermes config set dashboard.show_token_analytics true
```

Restart the dashboard and open **Analytics**. To check the manifest, card rendering and refresh behavior offline, run `node --test tests/card.cjs` from the checkout.

## How It Works

- The card calls `GET /api/analytics/usage?days=30` (authenticated via the dashboard session).
- Hit rate = `cache_read_tokens / (input_tokens + cache_read_tokens)`.
- No LLM calls are made — it is pure local data visualization.

## License

MIT
