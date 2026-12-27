/**
 * Cache Analytics — Token 缓存命中率卡片 (Analytics:top slot)
 *
 * 使用 Hermes Plugin SDK：从 /api/analytics/usage 读取 token 统计，
 * 计算缓存命中率并渲染为卡片，注入 Analytics 页面顶部。
 */
(function () {
  const SDK = window.__HERMES_PLUGIN_SDK__;
  if (!SDK || !window.__HERMES_PLUGINS__?.registerSlot) return;

  const { React, hooks, fetchJSON } = SDK;
  const { useState, useEffect, useCallback } = hooks;

  /** 数字格式化：1234567 -> 1.2M */
  function fmt(n) {
    n = Number(n) || 0;
    if (n >= 1e9) return (n / 1e9).toFixed(2) + "B";
    if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
    if (n >= 1e3) return (n / 1e3).toFixed(0) + "K";
    return String(n);
  }

  function fmtPct(v) {
    return (Number(v) || 0).toFixed(1) + "%";
  }

  function CacheHitCard() {
    const [data, setData] = useState(null);
    const [error, setError] = useState(null);

    const load = useCallback(() => {
      fetchJSON("/api/analytics/usage?days=30")
        .then((d) => {
          setData(d || {});
          setError(null);
        })
        .catch((e) => setError(String(e && e.message ? e.message : e)));
    }, []);

    useEffect(() => {
      load();
      // 每 5 分钟刷新一次
      const t = setInterval(load, 300000);
      return () => clearInterval(t);
    }, [load]);

    // ---- 样式（内联，兼容任何主题） ----
    const cardStyle = {
      background: "var(--color-card, #fff)",
      border: "1px solid var(--color-border, #E5E5E5)",
      borderRadius: "var(--radius, 0.75rem)",
      boxShadow: "0 1px 2px rgba(0,0,0,0.04), 0 1px 3px rgba(0,0,0,0.04)",
      padding: "16px 20px",
      marginBottom: "16px",
    };
    const titleStyle = {
      fontSize: "13px",
      fontWeight: 600,
      color: "var(--color-muted-foreground, #6E6E6E)",
      letterSpacing: "0.04em",
      textTransform: "uppercase",
      marginBottom: "12px",
    };
    const rowStyle = {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      padding: "4px 0",
      fontSize: "14px",
    };
    const labelStyle = { color: "var(--color-muted-foreground, #6E6E6E)" };
    const valueStyle = { fontWeight: 600, color: "var(--color-foreground, #1F1F1F)" };

    if (error) {
      return React.createElement(
        "div",
        { style: cardStyle },
        React.createElement("div", { style: titleStyle }, "⚡ Cache Hit Rate"),
        React.createElement(
          "p",
          { style: { color: "var(--color-destructive, #DC2626)", fontSize: "14px" } },
          "Failed to load: " + error
        )
      );
    }

    if (!data) {
      return React.createElement(
        "div",
        { style: cardStyle },
        React.createElement("div", { style: titleStyle }, "⚡ Cache Hit Rate"),
        React.createElement("p", { style: { color: "var(--color-muted-foreground, #6E6E6E)", fontSize: "14px" } }, "Loading...")
      );
    }

    const tokens = value => {
      const n = Number(value);
      return Number.isFinite(n) && n > 0 ? n : 0;
    };
    const t = data.totals || {};
    const input = tokens(t.total_input);
    const cacheRead = tokens(t.total_cache_read);
    const output = tokens(t.total_output);
    const total = input + cacheRead;
    const rate = total > 0 ? (cacheRead / total) * 100 : 0;

    // 最近 7 天趋势
    const daily = (Array.isArray(data.daily) ? data.daily : [])
      .filter(d => typeof d?.day === "string")
      .sort((a, b) => a.day.localeCompare(b.day))
      .slice(-7).map((d) => {
      const di = tokens(d.input_tokens);
      const dc = tokens(d.cache_read_tokens);
      const dt = di + dc;
      return {
        day: String(d.day || "").slice(5), // MM-DD
        rate: dt > 0 ? (dc / dt) * 100 : 0,
        cache: dc,
        input: di,
      };
    });

    // 命中率颜色：>90 绿，>70 蓝，否则橙
    const rateColor = rate >= 90 ? "#10A37F" : rate >= 70 ? "#2563EB" : "#F59E0B";

    const rows = [
      { label: "Cache Hit Rate", value: total ? fmtPct(rate) : "—", valueColor: rateColor, bold: true },
      { label: "Cache Read Tokens", value: fmt(cacheRead) },
      { label: "Uncached Input Tokens", value: fmt(input) },
      { label: "Output Tokens", value: fmt(output) },
      { label: "Total Prompt Tokens", value: fmt(total) },
    ];

    return React.createElement(
      "div",
      { style: cardStyle },
      React.createElement("div", { style: titleStyle }, "⚡ Cache Hit Rate"),
      React.createElement(
        "div",
        null,
        rows.map((r, i) =>
          React.createElement(
            "div",
            { key: i, style: rowStyle },
            React.createElement("span", { style: labelStyle }, r.label),
            React.createElement(
              "span",
              {
                style: Object.assign({}, valueStyle, r.valueColor ? { color: r.valueColor } : {}, r.bold ? { fontSize: "16px" } : {}),
              },
              r.value
            )
          )
        )
      ),
      daily.length > 0 &&
        React.createElement(
          "div",
          { style: { marginTop: "12px" } },
          React.createElement(
            "div",
            { style: { fontSize: "12px", color: "var(--color-muted-foreground, #6E6E6E)", marginBottom: "6px" } },
            "Last 7 Days"
          ),
          React.createElement(
            "div",
            { style: { display: "flex", gap: "6px", alignItems: "flex-end", height: "48px" } },
            daily.map((d, i) =>
              React.createElement(
                "div",
                {
                  key: i,
                  title: d.day + " 命中 " + (d.cache + d.input ? fmtPct(d.rate) : "—"),
                  style: {
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "2px",
                  },
                },
                React.createElement("div", {
                  style: {
                    width: "100%",
                    maxWidth: "28px",
                    height: Math.max(3, (d.rate / 100) * 40) + "px",
                    background: d.rate >= 90 ? "#10A37F" : "#2563EB",
                    borderRadius: "3px 3px 0 0",
                  },
                }),
                React.createElement(
                  "span",
                  { style: { fontSize: "10px", color: "var(--color-muted-foreground, #6E6E6E)" } },
                  d.day
                )
              )
            )
          )
        )
    );
  }

  window.__HERMES_PLUGINS__.registerSlot("cache-hit-rate", "analytics:top", CacheHitCard);
})();
