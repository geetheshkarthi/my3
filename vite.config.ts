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
import { loadEnv } from "vite";

// Local development only: makes SUPABASE_SERVICE_ROLE_KEY from .env.local visible to the server code.
// (Without the VITE_ prefix it is never put into browser files. On Cloudflare it is a Worker secret.)
Object.assign(process.env, loadEnv("development", process.cwd(), "SUPABASE_"));

export default defineConfig({
  vite: {
    // CJS-only dependency of @tanstack/react-store; must be pre-bundled or the browser cannot import it.
    optimizeDeps: { include: ["use-sync-external-store/shim", "use-sync-external-store/shim/with-selector"] },
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
