import type { NextConfig } from "next";

// Медиа берём только со своего хранилища (silo): боевой хост задаётся окружением
const mediaHost = process.env.NEXT_PUBLIC_MEDIA_HOST;
const mediaProtocol = process.env.NEXT_PUBLIC_MEDIA_PROTOCOL ?? "https";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    // Локальная разработка — silo на хосте; в прод добавляется только свой хост
    remotePatterns: [
      { protocol: "http", hostname: "localhost" },
      { protocol: "http", hostname: "127.0.0.1" },
      ...(mediaHost
        ? [{ protocol: mediaProtocol as "http" | "https", hostname: mediaHost }]
        : []),
    ],
  },
  // Tailwind 4 обрабатывается загрузчиком Turbopack
  turbopack: {
    // Корень сборки — папка проекта, а не домашний каталог оператора
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;