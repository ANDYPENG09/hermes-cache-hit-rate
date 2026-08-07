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

1. Clone or download this repo into your Hermes plugins directory:

   ```bash
   # HERMES_HOME is usually ~/.hermes
   git clone https://github.com/ANDYPENG09/hermes-cache-hit-rate.git \
     $HERMES_HOME/plugins/cache-hit-rate
   ```

2. Enable the plugin:

   ```bash
   hermes config set plugins.enabled '["cache-hit-rate"]'
   ```

3. Make sure token analytics is enabled:

   ```bash
   hermes config set dashboard.show_token_analytics true
   ```

4. Restart the dashboard (or trigger a plugin rescan from the browser):

   ```bash
   hermes dashboard --host 0.0.0.0 --port 9119 --no-open
   # then open /api/dashboard/plugins/rescan in your browser
   ```

5. Open the **Analytics** page — the card appears at the top.

## Layout

```
plugins/
└── cache-hit-rate/
    ├── manifest.json      # plugin manifest (slots: analytics:top)
    └── dist/
        └── index.js       # card component (Hermes Plugin SDK)
```

## How It Works

- The card calls `GET /api/analytics/usage?days=30` (authenticated via the dashboard session).
- Hit rate = `cache_read_tokens / (input_tokens + cache_read_tokens)`.
- No LLM calls are made — it is pure local data visualization.

## License

MIT
