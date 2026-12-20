"use client";

import { SUPPORT_EMAIL } from "@/lib/site";

// Kök düzen (layout) bile çöktüğünde gösterilir. Stil dosyaları yüklenmemiş olabileceği için kendi stilini taşır.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="tr">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 12,
          padding: 24,
          textAlign: "center",
          fontFamily: "system-ui, -apple-system, Segoe UI, sans-serif",
          background: "#F8F7F4",
          color: "#211D2B",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icon-192.png" alt="" width={72} height={72} style={{ borderRadius: 18 }} />
        <h1 style={{ fontSize: 24, margin: "8px 0 0" }}>Bee, bir şeyler ters gitti.</h1>
        <p style={{ margin: 0, color: "#6B6577", maxWidth: 340 }}>
          HEREBEE şu an açılamadı. Birazdan tekrar dene; düzelmezse {SUPPORT_EMAIL} adresine yaz.
        </p>
        <button
          onClick={reset}
          style={{
            marginTop: 12,
            height: 48,
            padding: "0 22px",
            border: 0,
            borderRadius: 12,
            background: "#6D45D9",
            color: "#fff",
            fontSize: 15,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Tekrar dene
        </button>
      </body>
    </html>
  );
}
