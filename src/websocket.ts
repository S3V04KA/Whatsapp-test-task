import WebSocket from "ws";
import { PORT } from "./config";
import { sendMessage } from "./whatsapp";
import { SendMessageCommand } from "./types";

let wss: WebSocket.Server;
let wsClients: Set<WebSocket> = new Set();

/**
 * Broadcasts a message to all connected WebSocket clients.
 * @param data - The data to broadcast.
 */
export function broadcastMessage(data: any) {
  try {
    wsClients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify(data));
      }
    });
    console.log(`Message broadcasted to ${wsClients.size} WebSocket clients.`);
  } catch (error) {
    console.error("Error broadcasting message:", error);
  }
}

/**
 * Starts the WebSocket server on the specified port.
 */
export function startWebSocketServer() {
  try {
    wss = new WebSocket.Server({ port: PORT });
    console.log(`WebSocket server started on port ${PORT}`);

    wss.on("connection", (ws) => {
      try {
        wsClients.add(ws);
        console.log("WebSocket client connected");

        ws.on("message", async (data) => {
          try {
            const command: SendMessageCommand = JSON.parse(data.toString());
            if (command.action === "send") {
              await sendMessage(command.to, command.message);
              console.log(`Message send command processed for ${command.to}`);
            }
          } catch (error) {
            console.error("Error processing message command:", error);
          }
        });

        ws.on("close", () => {
          try {
            wsClients.delete(ws);
            console.log("WebSocket client disconnected");
          } catch (error) {
            console.error("Error handling client disconnect:", error);
          }
        });
      } catch (error) {
        console.error("Error handling WebSocket connection:", error);
      }
    });
  } catch (error) {
    console.error("Failed to start WebSocket server:", error);
  }
}
