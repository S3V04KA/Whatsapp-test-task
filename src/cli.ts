import * as readline from "node:readline";
import { connectToWhatsApp, sendMessage } from "./whatsapp";
import { IncomingMessage } from "./types";

// Connect to WhatsApp and set up incoming message display
connectToWhatsApp(
  () => {
    console.log("Connected to WhatsApp via CLI");
  },
  (msg: IncomingMessage) => {
    console.log(`Incoming message from ${msg.from}: "${msg.message}"`);
  }
);

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

rl.setPrompt("WhatsApp> ");
rl.prompt();

rl.on("line", (input) => {
  const trimmedInput = input.trim();
  if (trimmedInput) {
    const parts = trimmedInput.split(/\s+/);
    const command = parts[0].toLowerCase();
    const args = parts.slice(1);
    if (command === "send") {
      if (args.length < 2) {
        console.log("Invalid send command. Usage: send <number> <message>");
      } else {
        const number = args[0];
        const message = args.slice(1).join(" ");
        // Basic validation
        if (!/^\d{10,15}$/.test(number)) {
          console.log("Invalid number. Must be 10-15 digits.");
        } else if (!message.trim()) {
          console.log("Message cannot be empty.");
        } else {
          // Send the message
          sendMessage(number, message);
        }
      }
    } else {
      console.log(`Unknown command: ${command}`);
    }
  }
  rl.prompt();
});

rl.on("close", () => {
  console.log("CLI closed.");
  process.exit(0);
});
