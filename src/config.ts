import * as dotenv from "dotenv";

dotenv.config();

export const PORT = parseInt(process.env.PORT || "8080", 10);
export const SESSION_FILE = process.env.SESSION_FILE || "./session.json";
