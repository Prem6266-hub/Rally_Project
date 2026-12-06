import { pool } from "./pool.js";

export async function initializeAIConversationSchema(): Promise<void> {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS ai_conversation_messages (
            id BIGSERIAL PRIMARY KEY,
            rally_id UUID NOT NULL REFERENCES rallies(id) ON DELETE CASCADE,
            user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
            content TEXT NOT NULL CHECK (length(trim(content)) > 0),
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `);

    await pool.query(`
        CREATE INDEX IF NOT EXISTS ai_conversation_messages_owner_order_idx
        ON ai_conversation_messages (rally_id, user_id, id)
    `);
}
