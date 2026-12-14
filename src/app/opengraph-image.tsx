import { ImageResponse } from "next/og";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#f6f3ec",
          padding: "64px",
          color: "#18181b",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "16px",
              fontSize: "34px",
              fontWeight: 700,
            }}
          >
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "10px",
                backgroundColor: "#b84a27",
              }}
            />
            SkillSwap
          </div>
          <div
            style={{
              fontSize: "24px",
              padding: "8px 18px",
              borderRadius: "8px",
              border: "2px solid #c4b8a2",
              backgroundColor: "#fcfaf5",
            }}
          >
            Ayush Kumar | Roll No: 2601040072
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div style={{ fontSize: "68px", fontWeight: 800, lineHeight: 1.08 }}>
            Your Skills Are Worth Sharing.
          </div>
          <div style={{ fontSize: "32px", color: "#57534e" }}>
            Teach one hour. Learn one hour. Keep every credit honest.
          </div>
        </div>

        <div style={{ fontSize: "24px", color: "#b84a27", fontWeight: 700 }}>
          10 Starting Credits · 3 Booking Cap · 2-Hour Refund Rule · Reconciled Ledger
        </div>
      </div>
    ),
    { ...size }
  );
}
