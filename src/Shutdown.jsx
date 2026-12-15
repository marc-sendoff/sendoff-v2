import React, { useState } from "react";
import { Logo } from "./components/core.jsx";

/* ============ SHUTDOWN NOTICE (Dec 14 2026) ============
   First thing every visitor sees. Plain and official on purpose: white page,
   the logo, the facts. "Continue to the site" lets people get at their saved
   trips until the site closes; it shows once per browser session.

   Set SHUTDOWN to false in main.jsx to take it off. */

export const CLOSES = "December 31, 2026";
const KEY = "sendoff:seen-shutdown";

export function seenShutdown() {
  try { return sessionStorage.getItem(KEY) === "1"; } catch { return false; }
}

export default function Shutdown({ onContinue }) {
  const [busy, setBusy] = useState(false);
  const go = () => {
    setBusy(true);
    try { sessionStorage.setItem(KEY, "1"); } catch {}
    onContinue?.();
  };
  const p = { fontSize: 17, lineHeight: 1.5, margin: "0 0 18px", color: "#1B1D2A" };
  const li = { ...p, margin: "0 0 12px", paddingLeft: 22, position: "relative" };
  const dash = { position: "absolute", left: 0, top: 12, width: 10, height: 2, background: "#1B1D2A" };
  return (
    <div style={{ minHeight: "100vh", background: "#fff", color: "#1B1D2A", fontFamily: "'Instrument Sans', system-ui, sans-serif",
      borderTop: "8px solid #1B1D2A", boxSizing: "border-box" }}>
      <div style={{ maxWidth: 560, margin: "0 auto", padding: "40px 24px 60px" }}>
        <div style={{ marginBottom: 44 }}><Logo /></div>
        <div style={{ fontSize: 12, letterSpacing: 3, textTransform: "uppercase", fontWeight: 700, color: "#6b6e7a", marginBottom: 16 }}>
          Notice · December 2026
        </div>
        <h1 style={{ fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, fontSize: "clamp(36px, 9vw, 52px)", letterSpacing: -1.5, lineHeight: 1.02, margin: "0 0 10px" }}>
          Sendoff is shutting down.
        </h1>
        <div style={{ fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 700, fontSize: "clamp(20px, 5vw, 26px)", color: "#6b6e7a", margin: "0 0 28px" }}>
          For real this time.
        </div>
        <p style={p}>Thank you for using Sendoff. The idea was right. It needs more than one person to build, run and grow, and I've reached the limit of what one can do.</p>
        <p style={{ ...p, fontWeight: 700, marginBottom: 10 }}>What happens now</p>
        <div style={li}><span style={dash} />The site stays online until {CLOSES}.</div>
        <div style={li}><span style={dash} />Every paid Sendoff+ membership, monthly or yearly, is refunded in full. Refunds go back to your card automatically within 7 days. Nothing to do on your end.</div>
        <div style={li}><span style={dash} />Founders seats are refunded the same way.</div>
        <div style={li}><span style={dash} />Your account and saved trips are deleted when the site closes.</div>
        <div style={li}><span style={dash} />Questions: <a href="mailto:support@sendofftrips.com" style={{ color: "#1B1D2A" }}>support@sendofftrips.com</a></div>
        <p style={{ ...p, marginTop: 24 }}>A new project is coming. Thank you for the sends.</p>
        <p style={{ ...p, fontWeight: 700, marginBottom: 36 }}>Marc, founder</p>
        <button onClick={go} disabled={busy} style={{ display: "block", width: "100%", padding: "16px 20px", fontSize: 16, fontWeight: 700,
          fontFamily: "inherit", color: "#fff", background: "#1B1D2A", border: 0, borderRadius: 10, cursor: "pointer" }}>
          Continue to the site
        </button>
        <div style={{ fontSize: 13, color: "#6b6e7a", marginTop: 12, textAlign: "center" }}>Everything still works until {CLOSES}.</div>
      </div>
    </div>
  );
}
