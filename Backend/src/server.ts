import "dotenv/config";
import { createServer } from "http";
import app from "./app.js";
import { initializeSocket } from "./socket.js";
import { initializeAIConversationSchema } from "./db/aiConversationSchema.js";

const PORT = Number(process.env.PORT) || 3000;

const httpServer = createServer(app);

async function startServer() {
    await initializeAIConversationSchema();
    initializeSocket(httpServer);

    httpServer.listen(PORT, () => {
        console.log(`Rally backend running on port ${PORT}`);
    });
}

startServer().catch((error: unknown) => {
    console.error("Failed to initialize Rally backend:", error);
    process.exitCode = 1;
});