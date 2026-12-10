// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { fileURLToPath } from "node:url";

// With VITE_DEMO_MODE=true, the Supabase client and data service are replaced by
// offline stand-ins from src/lib/demo, so no Supabase code reaches the bundle.
function demoModePlugin() {
  let demo = false;
  return {
    name: "signal-demo-mode",
    enforce: "pre" as const,
    configResolved(config: { env: Record<string, unknown> }) {
      demo = config.env["VITE_DEMO_MODE"] === "true";
    },
    resolveId(source: string) {
      if (!demo || source.includes("/demo/")) return null;
      const match = /(?:^|[\\/])lib[\\/](supabase|feedback-service)(?:\.ts)?$/.exec(source);
      if (!match) return null;
      return fileURLToPath(new URL(`./src/lib/demo/${match[1]}.ts`, import.meta.url)).replace(
        /\\/g,
        "/",
      );
    },
  };
}

export default defineConfig({
  vite: { plugins: [demoModePlugin()] },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
