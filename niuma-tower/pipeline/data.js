/* 台股盤後流水線 — 範例資料（全部為示意，非真實行情）
   結構完全對齊 /workspace/tw-report/out/postclose_schema_v1.md（v1.0）。
   真實資料接上方式：見 README.md；此檔只在讀不到 postclose_latest.json 時才會被使用。 */

window.PIPELINE_CONFIG = {
  // 真實資料檔（同源相對路徑）。要接 /workspace/tw-report/out/postclose_latest.json，
  // 請把該檔複製或軟連結到本資料夾（或改成能被同源伺服器提供的相對路徑）。
  // 也可在網址加 ?src=相對路徑 臨時指定。只接受相對路徑，不接受 http(s):// 或 // 開頭。
  livePath: "./postclose_latest.json",
  reviewPath: "./review_intraday_latest.json",
  // true：讀到檔就當真實資料（不標範例）。檔內 mode 若仍寫 demo 也照樣當真實；要嚴格依 mode 就改 false。
  treatFileAsLive: true,
  // 範例資料每一步流水線高亮間隔（毫秒），純展示用
  demoStageMs: 1900
};

window.PIPELINE_DEMO = {
  schema_version: "1.0",
  generated_at: "2026-12-02T16:05:00+08:00",
  trade_date: "2026-12-02",
  mode: "demo",
  data_status: "ok",
  official_recheck: false,
  sources: [
    { id: "demo_price", dataset: "範例", status: "ok", data_time: "2026-12-02", fetched_at: "2026-12-02T16:05:00+08:00", error: null }
  ],
  signals: {
    volume_price: [
      { id: "demo-2330-vp-01", target_type: "stock", name: "台積電", code: "2330",
        signal_type: "volume_spike", signal_label: "放量", strength: 82, strength_label: "強",
        metrics: { volume_ratio: 2.3, change_pct: 1.8 }, metrics_units: { volume_ratio: "倍", change_pct: "%" },
        status: "ok", data_time: "2026-12-02", source_id: "demo_price", note: "", backtest_ref: null },
      { id: "demo-2603-vp-02", target_type: "stock", name: "長榮", code: "2603",
        signal_type: "price_volume_divergence", signal_label: "量價背離", strength: 58, strength_label: "中",
        metrics: { volume_ratio: 1.9, change_pct: -0.6 }, metrics_units: { volume_ratio: "倍", change_pct: "%" },
        status: "ok", data_time: "2026-12-02", source_id: "demo_price", note: "", backtest_ref: null },
      { id: "demo-0050-vp-03", target_type: "etf", name: "元大台灣50", code: "0050",
        signal_type: "big_move", signal_label: "大幅波動", strength: 41, strength_label: "弱",
        metrics: { volume_ratio: 1.4, change_pct: 2.4 }, metrics_units: { volume_ratio: "倍", change_pct: "%" },
        status: "ok", data_time: "2026-12-02", source_id: "demo_price", note: "", backtest_ref: null }
    ],
    institutional: [
      { id: "demo-2330-in-01", target_type: "stock", name: "台積電", code: "2330",
        signal_type: "inst_foreign_buy", signal_label: "外資買超", strength: 76, strength_label: "強",
        metrics: { net_buy_lots: 12500, net_buy_amount: 38.2 }, metrics_units: { net_buy_lots: "張", net_buy_amount: "億元" },
        status: "ok", data_time: "2026-12-02", source_id: "demo_inst", note: "", backtest_ref: null },
      { id: "demo-2454-in-02", target_type: "stock", name: "聯發科", code: "2454",
        signal_type: "inst_trust_buy", signal_label: "投信買超", strength: 63, strength_label: "中",
        metrics: { net_buy_lots: 1800, net_buy_amount: 21.4 }, metrics_units: { net_buy_lots: "張", net_buy_amount: "億元" },
        status: "ok", data_time: "2026-12-02", source_id: "demo_inst", note: "", backtest_ref: null },
      { id: "demo-0056-in-03", target_type: "etf", name: "元大高股息", code: "0056",
        signal_type: "inst_consecutive_buy", signal_label: "法人連買", strength: 49, strength_label: "中",
        metrics: { consecutive_days: 4, net_buy_lots: 5200 }, metrics_units: { consecutive_days: "天", net_buy_lots: "張" },
        status: "ok", data_time: "2026-12-02", source_id: "demo_inst", note: "", backtest_ref: null },
      { id: "demo-2382-in-04", target_type: "stock", name: "廣達", code: "2382",
        signal_type: "inst_dealer_buy", signal_label: "自營商買超", strength: null, strength_label: null,
        metrics: {}, metrics_units: {},
        status: "failed", data_time: "2026-12-02", source_id: "demo_inst", note: "示範：單筆抓取失敗的顯示", backtest_ref: null }
    ],
    ptt_sentiment: [
      { id: "demo-mkt-pt-01", target_type: "market", name: "全市場", code: null,
        signal_type: "ptt_fomo_extreme", signal_label: "害怕錯過偏高", strength: 71, strength_label: "強",
        metrics: { mention_rate: 37.5 }, metrics_units: { mention_rate: "次/千則" },
        status: "ok", data_time: "2026-12-02", source_id: "demo_ptt", note: "", backtest_ref: null },
      { id: "demo-mkt-pt-02", target_type: "market", name: "全市場", code: null,
        signal_type: "ptt_chase_extreme", signal_label: "追高情緒偏高", strength: 54, strength_label: "中",
        metrics: { mention_rate: 22.1 }, metrics_units: { mention_rate: "次/千則" },
        status: "ok", data_time: "2026-12-02", source_id: "demo_ptt", note: "", backtest_ref: null },
      { id: "demo-mkt-pt-03", target_type: "market", name: "全市場", code: null,
        signal_type: "ptt_panic_extreme", signal_label: "恐慌情緒", strength: 33, strength_label: "弱",
        metrics: { mention_rate: 9.4 }, metrics_units: { mention_rate: "次/千則" },
        status: "ok", data_time: "2026-12-02", source_id: "demo_ptt", note: "", backtest_ref: null }
    ]
  },
  category_status: {
    volume_price:  { status: "ok", note: "" },
    institutional: { status: "ok", note: "" },
    ptt_sentiment: { status: "ok", note: "" }
  },
  summary: { volume_price: 3, institutional: 3, ptt_sentiment: 3, total: 9 },
  disclaimer: "非投資建議；僅供內部自行判斷，系統不下單。",

  /* ↓↓ 以下 demo_extras 不屬於 v1.0 欄位：只給範例模式的圖表動畫用（純示意）。
     真實檔沒有這個欄位時，圖表會自動退回「只畫真實 signals 的強度」，或整塊隱藏。 */
  demo_extras: {
    replay_seed: 20261202,                                  // 大盤回放（^TWII 示意走勢）亂數種子
    volume_ratio_hist: [2,4,7,12,16,19,17,13,10,7,5,4,3,2,2,1],   // 量比分布（示意），16 格：0.6倍 起，每格 0.15 倍
    inst_cumulative_seed: 77,                               // 三大法人累計買賣超折線（示意）種子
    ptt_heat: {                                             // 三列（追高／害怕錯過／恐慌）× 16 個時段，0–1
      seed: 4242
    }
  }
};
