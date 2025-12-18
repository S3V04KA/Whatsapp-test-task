import {
  makeWASocket,
  DisconnectReason,
  useMultiFileAuthState,
} from "@whiskeysockets/baileys";
import qrcode from "qrcode-terminal";
import pino from "pino";
import { IncomingMessage } from "./types";
import { broadcastMessage } from "./websocket";

let sock: any;

/**
 * Sends a text message to a WhatsApp number.
 * @param phoneNumber - The phone number to send the message to.
 * @param message - The message content.
 */
export async function sendMessage(phoneNumber: string, message: string) {
  const jid = phoneNumber + "@s.whatsapp.net";
  try {
    await sock.sendMessage(jid, { text: message });
    console.log(`Message sent successfully to ${phoneNumber}: "${message}"`);
  } catch (error: any) {
    if (error.statusCode === 404) {
      console.error(
        `Phone number ${phoneNumber} is not registered on WhatsApp.`
      );
    } else {
      console.error(`Error sending message to ${phoneNumber}:`, error);
    }
  }
}

/**
 * Connects to WhatsApp using Baileys library and sets up event handlers.
 * @param onConnected - Callback function to execute when connected.
 * @param onMessage - Optional callback for incoming messages.
 */
export async function connectToWhatsApp(
  onConnected: () => void,
  onMessage?: (msg: IncomingMessage) => void
) {
  try {
    const logger = pino({ level: "silent" });

    const { state, saveCreds } = await useMultiFileAuthState(
      "./auth_info_baileys"
    );

    sock = makeWASocket({
      auth: state,
      printQRInTerminal: false, // We will handle QR display manually
    });

    sock.ev.on("connection.update", (update: any) => {
      try {
        const { connection, lastDisconnect, qr } = update;

        if (qr) {
          console.log("QR Code received, scan it with your WhatsApp app:");
          qrcode.generate(qr, { small: true });
        }

        if (connection === "close") {
          const shouldReconnect =
            (lastDisconnect?.error as any)?.output?.statusCode !==
            DisconnectReason.loggedOut;
          console.log(
            "Connection closed due to ",
            lastDisconnect?.error,
            ", reconnecting ",
            shouldReconnect
          );
          if (shouldReconnect) {
            connectToWhatsApp(onConnected);
          }
        } else if (connection === "open") {
          console.log("Connected to WhatsApp!");
          onConnected();
        }
      } catch (error) {
        console.error("Error handling connection update:", error);
      }
    });

    sock.ev.on("messages.upsert", (m: any) => {
      try {
        const msg = m.messages[0];
        if (!msg.key.fromMe && m.type === "notify") {
          const from = msg.key.remoteJid;
          const message =
            msg.message?.conversation ||
            msg.message?.extendedTextMessage?.text ||
            "";
          const data: IncomingMessage = {
            from: from?.replace("@s.whatsapp.net", ""),
            message: message,
            timestamp: msg.messageTimestamp,
          };
          // Call onMessage callback if provided
          if (onMessage) onMessage(data);
          // Forward to all WebSocket clients
          broadcastMessage(data);
          console.log(
            `Incoming message from ${data.from}: "${data.message}" forwarded to WebSocket clients.`
          );
        }
      } catch (error) {
        console.error("Error handling incoming message:", error);
      }
    });

    sock.ev.on("creds.update", async (creds: any) => {
      try {
        await saveCreds();
      } catch (error) {
        console.error("Error updating credentials:", error);
      }
    });
  } catch (error) {
    console.error("Error initializing WhatsApp connection:", error);
  }
}
