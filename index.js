const express = require("express");
const cors = require("cors");
const fetch = require("node-fetch");

const app = express();

/* =========================
   MIDDLEWARE
========================= */
app.use(cors());
app.use(express.json());

/* =========================
   ENV
========================= */
const PI_API_KEY = process.env.PI_API_KEY;
const PI_API_URL = "https://api-testnet.minepi.com/v2";

/* =========================
   HEALTH CHECK
========================= */
app.get("/", (req, res) => {
  res.json({
    ok: true,
    service: "shiko-lingo-backend",
    env: PI_API_KEY ? "ready" : "missing_api_key",
  });
});

/* =========================
   PI API ROUTER
========================= */
app.post("/pi", async (req, res) => {
  const { action } = req.query;
  const body = req.body || {};

  if (!PI_API_KEY) {
    return res.status(500).json({
      error: "PI_API_KEY_NOT_SET",
    });
  }

  console.log("🔥 PI API HIT:", action);

  /* ===== AUTH VERIFY ===== */
  if (action === "auth") {
    const { accessToken } = body;

    if (!accessToken) {
      return res.status(400).json({
        error: "ACCESS_TOKEN_REQUIRED",
      });
    }

    try {
      const meRes = await fetch(`${PI_API_URL}/me`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!meRes.ok) {
        return res.status(401).json({
          error: "INVALID_ACCESS_TOKEN",
        });
      }

      const user = await meRes.json();
      return res.json({ success: true, user });
    } catch (err) {
      console.error("❌ AUTH FAILED:", err);
      return res.status(500).json({ error: "PI_AUTH_FAILED" });
    }
  }

  /* ===== APPROVE PAYMENT ===== */
  if (action === "approve") {
    const { paymentId } = body;

    if (!paymentId) {
      return res.status(400).json({
        error: "PAYMENT_ID_REQUIRED",
      });
    }

    try {
      const piRes = await fetch(
        `${PI_API_URL}/payments/${paymentId}/approve`,
        {
          method: "POST",
          headers: {
            Authorization: `Key ${PI_API_KEY}`,
            "Content-Type": "application/json",
          },
        }
      );

      const data = await piRes.json();

      if (!piRes.ok) {
        return res.status(piRes.status).json(data);
      }

      return res.json(data);
    } catch (err) {
      console.error("❌ APPROVE FAILED:", err);
      return res.status(500).json({ error: "PI_APPROVE_FAILED" });
    }
  }

  /* ===== COMPLETE PAYMENT ===== */
  if (action === "complete") {
    const { paymentId, txid } = body;

    if (!paymentId || !txid) {
      return res.status(400).json({
        error: "PAYMENT_ID_AND_TXID_REQUIRED",
      });
    }

    try {
      const piRes = await fetch(
        `${PI_API_URL}/payments/${paymentId}/complete`,
        {
          method: "POST",
          headers: {
            Authorization: `Key ${PI_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ txid }),
        }
      );

      const data = await piRes.json();

      if (!piRes.ok) {
        return res.status(piRes.status).json(data);
      }

      return res.json(data);
    } catch (err) {
      console.error("❌ COMPLETE FAILED:", err);
      return res.status(500).json({ error: "PI_COMPLETE_FAILED" });
    }
  }

  return res.status(404).json({ error: "NOT_FOUND" });
});

/* =========================
   START SERVER
========================= */
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`🚀 Backend running on port ${PORT}`);
});
