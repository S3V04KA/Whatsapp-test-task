import { connectToWhatsApp } from "./whatsapp";
import { startWebSocketServer } from "./websocket";

(async () => {
  if (process.env.CLI === "true") {
    await import("./cli");
  } else {
    connectToWhatsApp(() => startWebSocketServer());
  }
})();
