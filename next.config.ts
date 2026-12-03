import type { NextConfig } from "next";

type RemotePattern = NonNullable<NonNullable<NextConfig["images"]>["remotePatterns"]>[number];

/**
 * Allow next/image to optimise images uploaded to Supabase Storage.
 * Hosted projects live on *.supabase.co; a self-hosted / custom-domain
 * project is picked up from NEXT_PUBLIC_SUPABASE_URL at build time.
 */
function supabaseImagePatterns(): RemotePattern[] {
  const patterns: RemotePattern[] = [
    { protocol: "https", hostname: "**.supabase.co", pathname: "/storage/v1/object/public/**" },
  ];
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!raw) return patterns;
  try {
    const url = new URL(raw);
    patterns.push({
      protocol: url.protocol === "http:" ? "http" : "https",
      hostname: url.hostname,
      port: url.port,
      pathname: "/storage/v1/object/public/**",
    });
  } catch {
    // Ignore malformed URLs here – the app reports them at runtime instead.
  }
  return patterns;
}

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: supabaseImagePatterns(),
  },
  experimental: {
    serverActions: {
      // Onboarding can submit several product photos in one go (demo mode
      // stores them as compressed data URLs).
      bodySizeLimit: "6mb",
    },
  },
};

export default nextConfig;
