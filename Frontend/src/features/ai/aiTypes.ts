export interface ChatWithAIData {
    prompt: string;
    rallyId: string;
}

export interface ChatWithAIResponse {
    status: string;
    data: {
        response: unknown;
    };
}

export type AIActionDecision = "CONFIRM" | "REJECT";

export interface ResolveAIActionData {
    decision: AIActionDecision;
}

export interface ResolveAIActionResponse {
    status: string;
    data: unknown;
}

export interface RallyInsightsResponse {
    status: string;
    data: unknown;
}

export interface ConversationAnalysisData {
    question?: string;
}

export interface ConversationAnalysisResponse {
    status: string;
    data: unknown;
}

export interface AIConversationMessage {
    id: string;
    role: "user" | "assistant";
    content: string;
    created_at: string;
}

export interface AIConversationHistoryResponse {
    status: string;
    data: {
        messages: AIConversationMessage[];
    };
}
