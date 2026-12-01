import type { NextConfig } from "next";

type RemotePattern = Exclude<NonNullable<NextConfig["images"]>["remotePatterns"], undefined>[number];

const STORAGE_PATH = "/storage/v1/object/public/**";

// Local Supabase (supabase start) serves images from 127.0.0.1, which the image
// optimizer blocks by default to prevent SSRF. Allow it only when the configured
// Supabase URL is itself local, so hosted deployments keep the protection.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL)
  : null;
const usesLocalSupabase =
  supabaseUrl?.hostname === "127.0.0.1" || supabaseUrl?.hostname === "localhost";

const remotePatterns: RemotePattern[] = [
  { protocol: "https", hostname: "*.supabase.co", pathname: STORAGE_PATH },
];

if (supabaseUrl && usesLocalSupabase) {
  remotePatterns.push({
    protocol: "http",
    hostname: supabaseUrl.hostname,
    port: supabaseUrl.port,
    pathname: STORAGE_PATH,
  });
}

const nextConfig: NextConfig = {
  // Playwright builds each e2e flavour into its own dir (NEXT_PUBLIC_* values are inlined at build time).
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  reactCompiler: true,
  cacheComponents: true,
  images: {
    remotePatterns,
    dangerouslyAllowLocalIP: usesLocalSupabase,
  },
  experimental: {
    serverActions: {
      // Project images are capped at 5 MB; the extra room covers multipart overhead and form fields.
      bodySizeLimit: "6mb",
    },
  },
};

export default nextConfig;
