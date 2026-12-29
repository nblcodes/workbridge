import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: false,
  serverExternalPackages: ["pdfkit"],
  // 프로필 이미지와 포트폴리오를 함께 올릴 수 있는 크기. 파일당 4MB 제한은 saveUpload에서 검사합니다.
  experimental: { serverActions: { bodySizeLimit: "9mb" } },
  // 이름을 조합해 읽는 마크업이라 배포 번들에 자동으로 포함되지 않을 수 있습니다.
  outputFileTracingIncludes: {
    "/*": ["./src/components/landing/wishket-markup/*.html", "./public/wishket/static/fonts/*.otf"],
  },
  async redirects() {
    return [{ source: "/home", destination: "/", permanent: false }];
  },
  turbopack: {
    rules: {
      "globals.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
