import { pool } from "../db/pool.js";

export type AIConversationRole = "user" | "assistant";

export interface AIConversationEntry {
    role: AIConversationRole;
    content: string;
}

export async function getAIConversation(rallyId: string, userId: string) {
    const membership = await pool.query(
        `SELECT 1
         FROM rally_members
         WHERE rally_id = $1 AND user_id = $2`,
        [rallyId, userId],
    );

    if (membership.rows.length === 0) {
        throw new Error("Rally not found or access denied");
    }

    const result = await pool.query(
        `SELECT id, role, content, created_at
         FROM (
             SELECT id, role, content, created_at
             FROM ai_conversation_messages
             WHERE rally_id = $1 AND user_id = $2
             ORDER BY id DESC
             LIMIT 200
         ) recent_messages
         ORDER BY id ASC`,
        [rallyId, userId],
    );

    return result.rows;
}

export async function appendAIConversation(
    rallyId: string,
    userId: string,
    entries: AIConversationEntry[],
): Promise<void> {
    const membership = await pool.query(
        `SELECT 1
         FROM rally_members
         WHERE rally_id = $1 AND user_id = $2`,
        [rallyId, userId],
    );

    if (membership.rows.length === 0) {
        throw new Error("Rally not found or access denied");
    }

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        for (const entry of entries) {
            await client.query(
                `INSERT INTO ai_conversation_messages
                    (rally_id, user_id, role, content)
                 VALUES ($1, $2, $3, $4)`,
                [rallyId, userId, entry.role, entry.content],
            );
        }

        await client.query("COMMIT");
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}
