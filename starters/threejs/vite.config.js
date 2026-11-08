import { readFileSync } from "node:fs";
import { defineConfig } from "vite";

/* room.js is the room's server half: Player Two runs it from the root of the build you push, so it goes into dist/ as
   it is, never bundled into the page. (npm run dev serves it at /room.js already, where the SDK's stand-in finds it.) */
const roomJs = {
  name: "player-two-room-js",
  generateBundle() {
    this.emitFile({ type: "asset", fileName: "room.js", source: readFileSync(new URL("./room.js", import.meta.url), "utf8") });
  },
};

export default defineConfig({
  plugins: [roomJs],
  /* three.js alone is about 560 KB (140 KB gzipped): not worth a warning on every build */
  build: { chunkSizeWarningLimit: 1000 },
});
