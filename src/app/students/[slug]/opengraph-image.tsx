import { ImageResponse } from "next/og";
import { getPublicProfile } from "@/lib/directory";
import { gradeLabel, initials } from "@/lib/profile";

export const alt = "Buildemics student profile";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await getPublicProfile(slug);
  const name = p?.name ?? "Buildemics Student";
  const meta = p ? [p.school, p.grade && gradeLabel(p.grade)].filter(Boolean).join("  ·  ") : "";
  const skills = p?.skills.slice(0, 5) ?? [];

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#F1F5F6", fontFamily: "sans-serif" }}>
        <div style={{ height: 18, display: "flex", backgroundImage: "linear-gradient(90deg, #BA8CEE, #5C1FD0, #2F1AA3)" }} />
        <div style={{ flex: 1, display: "flex", flexDirection: "column", padding: "56px 72px", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
            <div
              style={{
                width: 168,
                height: 168,
                borderRadius: 40,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "white",
                fontSize: 72,
                fontWeight: 800,
                backgroundImage: "linear-gradient(135deg, #BA8CEE, #5C1FD0 45%, #2F1AA3)",
              }}
            >
              {initials(name)}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10, flex: 1 }}>
              {p?.featured && (
                <div style={{ display: "flex" }}>
                  <div style={{ background: "#5C1FD0", color: "white", fontSize: 24, fontWeight: 700, padding: "6px 18px", borderRadius: 999 }}>
                    ★ Buildemics Researcher
                  </div>
                </div>
              )}
              <div style={{ fontSize: 64, fontWeight: 800, color: "#252829", lineHeight: 1.05 }}>{name}</div>
              {meta && <div style={{ fontSize: 28, color: "#5f6668" }}>{meta}</div>}
            </div>
          </div>
          <div style={{ fontSize: 36, color: "#252829", lineHeight: 1.3, display: "flex" }}>{(p?.headline ?? "").slice(0, 120)}</div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", gap: 12 }}>
              {skills.map((s) => (
                <div key={s} style={{ background: "#F4F2FF", color: "#2F1AA3", fontSize: 24, fontWeight: 600, padding: "8px 18px", borderRadius: 999 }}>
                  {s}
                </div>
              ))}
            </div>
            <div style={{ fontSize: 26, fontWeight: 700, color: "#5C1FD0" }}>Buildemics Student Directory</div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
