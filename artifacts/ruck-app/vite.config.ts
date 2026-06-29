import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

export default defineConfig(async ({ command }) => {
  const isServe = command === "serve";

  const rawPort = process.env.PORT;
  const port = rawPort ? Number(rawPort) : 5173;

  if (isServe && (!rawPort || Number.isNaN(port) || port <= 0)) {
    throw new Error("PORT environment variable is required for the dev server.");
  }

  const basePath = process.env.BASE_PATH ?? "/";

  if (isServe && !process.env.BASE_PATH) {
    throw new Error(
      "BASE_PATH environment variable is required for the dev server.",
    );
  }

  return {
    base: basePath,
    plugins: [
      react(),
      tailwindcss(),
      ...(isServe && process.env.NODE_ENV !== "production"
        ? [
            (await import("@replit/vite-plugin-runtime-error-modal")).default(),
            ...(process.env.REPL_ID !== undefined
              ? [
                  await import("@replit/vite-plugin-cartographer").then((m) =>
                    m.cartographer({
                      root: path.resolve(import.meta.dirname, ".."),
                    }),
                  ),
                  await import("@replit/vite-plugin-dev-banner").then((m) =>
                    m.devBanner(),
                  ),
                ]
              : []),
          ]
        : []),
    ],
    resolve: {
      alias: {
        "@": path.resolve(import.meta.dirname, "src"),
        "@assets": path.resolve(
          import.meta.dirname,
          "..",
          "..",
          "attached_assets",
        ),
      },
      dedupe: ["react", "react-dom"],
    },
    root: path.resolve(import.meta.dirname),
    build: {
      outDir: path.resolve(import.meta.dirname, "dist"),
      emptyOutDir: true,
    },
    server: {
      port,
      strictPort: true,
      host: "0.0.0.0",
      allowedHosts: true,
      fs: { strict: true },
    },
    preview: {
      port,
      host: "0.0.0.0",
      allowedHosts: true,
    },
  };
});
