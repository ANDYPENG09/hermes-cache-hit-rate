const assert = require("node:assert/strict");
const {test} = require("node:test");
const {readFileSync} = require("node:fs");
const vm = require("node:vm");
const manifest = require("../manifest.json");
const source = readFileSync(require.resolve("../" + manifest.entry), "utf8");

function mount() {
  let render, effect, refresh, disposed = false, cursor, response;
  const state = [];
  const hooks = {
    useState(initial) {
      const i = cursor++;
      if (!(i in state)) state[i] = initial;
      return [state[i], value => state[i] = value];
    },
    useCallback: f => f,
    useEffect: f => effect = f,
  };
  const SDK = {
    hooks,
    React: {createElement: (tag, attrs, ...children) => ({tag, attrs, children})},
    fetchJSON: async path => {
      assert.equal(path, "/api/analytics/usage?days=30");
      if (response instanceof Error) throw response;
      return response;
    },
  };
  const plugins = {registerSlot(name, slot, component) {
    assert.equal(name, manifest.name);
    assert.equal(slot, manifest.slots[0]);
    render = () => { cursor = 0; return JSON.stringify(component()); };
  }};
  vm.runInNewContext(source, {
    window: {__HERMES_PLUGIN_SDK__: SDK, __HERMES_PLUGINS__: plugins},
    setInterval(fn, ms) { assert.equal(ms, 300000); refresh = fn; return 1; },
    clearInterval(id) { disposed = id === 1; },
  });
  assert.match(render(), /Loading/);
  let cleanup;
  return {
    async load(data) {
      response = data;
      if (!refresh) cleanup = effect();
      else refresh();
      await new Promise(resolve => setImmediate(resolve));
      return render();
    },
    close() { cleanup(); assert.ok(disposed); }
  };
}

test("manifest resolves, totals and latest seven days render in date order", async () => {
  const c = mount();
  const daily = Array.from({length: 8}, (_, i) => ({day: "2026-12-0" + (8-i), input_tokens: 1}));
  const html = await c.load({totals: {total_input: 1, total_cache_read: 3}, daily});
  assert.match(html, /75.0%/);
  assert.doesNotMatch(html, /12-01/);
  assert.ok(html.indexOf("12-02") >= 0 && html.indexOf("12-02") < html.indexOf("12-08"));
  c.close();
});
test("failed refresh recovers, zero prompt count is unavailable", async () => {
  const c = mount();
  assert.match(await c.load(new Error("offline")), /Failed to load: offline/);
  assert.match(await c.load({totals: {}, daily: {}}), /—/);
  assert.match(await c.load({totals: {total_input: 3}, daily: [null]}), /0.0%/);
  c.close();
});
