/* ==========================================
   TradingSystem Proxy Server
   Version: Yahoo Finance + Foreign Flow
   Compatible: Railway / Render / Vercel / Cloud Run
============================================= */

const express = require("express");
const fetch = require("node-fetch");
const cors = require("cors");

const app = express();
app.use(cors());

/* -------------------------------------------
   1. YAHOO PRICE API
------------------------------------------- */
app.get("/price", async (req, res) => {
  const symbol = req.query.symbol;
  if (!symbol) return res.json({ error: "no_symbol" });

  const ySymbol = symbol + ".JK";
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${ySymbol}`;

  try {
    const r = await fetch(url);
    const j = await r.json();

    const price = j?.chart?.result?.[0]?.meta?.regularMarketPrice;

    if (!price) {
      return res.json({
        error: "price_not_found",
        raw: j,
      });
    }

    return res.json({
      symbol,
      price,
      currency: j.chart.result[0].meta.currency,
    });
  } catch (e) {
    return res.json({
      error: "yahoo_fetch_failed",
      message: String(e),
    });
  }
});

/* -------------------------------------------
   2. FOREIGN FLOW API
   (Stockbit endpoint or internal data)
------------------------------------------- */
app.get("/foreign/:symbol", async (req, res) => {
  const symbol = req.params.symbol;

  // STOCKBIT API (gunakan endpoint alternatif)
  const url = `https://app.stockbit.com/h/foreign/summary?code=${symbol}`;

  try {
    const r = await fetch(url);
    const html = await r.text();

    // PARSING NILAI BUY/SELL
    const buyMatch = html.match(/"Buy":(\d+)/);
    const sellMatch = html.match(/"Sell":(\d+)/);

    if (!buyMatch || !sellMatch) {
      return res.json({
        symbol,
        buy: null,
        sell: null,
        net: null,
        error: "data_not_found",
        message: "Stockbit tidak memberikan data",
      });
    }

    const buy = Number(buyMatch[1]);
    const sell = Number(sellMatch[1]);
    const net = buy - sell;

    return res.json({
      symbol,
      buy,
      sell,
      net,
      fetched_at: new Date().toISOString(),
    });

  } catch (err) {
    return res.json({
      error: "foreign_fetch_failed",
      details: String(err),
    });
  }
});

/* -------------------------------------------
   SERVER START (Railway auto assigns port)
------------------------------------------- */
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Proxy server running on port ${PORT}`);
});
