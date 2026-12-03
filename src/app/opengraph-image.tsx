import { ImageResponse } from "next/og";
import { SITE_DESCRIPTION, SITE_NAME } from "@/components/seo/site";

export const alt = `${SITE_NAME} — торты на заказ из натуральных ингредиентов`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** OG-изображение по умолчанию для страниц без своего */
export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "72px",
        backgroundImage:
          "linear-gradient(135deg, #fffcf7 0%, #fbf3e7 55%, #f6ced3 100%)",
        color: "#33241d",
        fontFamily: "sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "14px",
          fontSize: "26px",
          fontWeight: 600,
          letterSpacing: "2px",
          textTransform: "uppercase",
          color: "#b25a68",
        }}
      >
        <div
          style={{
            width: "22px",
            height: "22px",
            borderRadius: "99px",
            backgroundColor: "#c98a5e",
          }}
        />
        Торты на заказ · Москва
      </div>

      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: "104px", fontWeight: 700, lineHeight: 1.05 }}>
          {SITE_NAME}
        </div>
        <div
          style={{
            marginTop: "26px",
            maxWidth: "780px",
            fontSize: "34px",
            lineHeight: 1.35,
            color: "#6b544a",
          }}
        >
          {SITE_DESCRIPTION}
        </div>
      </div>

      <div style={{ display: "flex", gap: "18px" }}>
        {[
          "Цена за килограмм",
          "Доставка и самовывоз",
          "Оплата при получении",
        ].map((chip) => (
          <div
            key={chip}
            style={{
              padding: "14px 26px",
              borderRadius: "99px",
              backgroundColor: "#fffaf3",
              border: "3px solid #ecd9bd",
              fontSize: "28px",
              color: "#4a362e",
            }}
          >
            {chip}
          </div>
        ))}
      </div>
    </div>,
    { ...size },
  );
}
