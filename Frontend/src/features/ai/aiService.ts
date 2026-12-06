import { apiRequest } from "../../services/api";

import type {
    ChatWithAIData,
    ChatWithAIResponse,
    ResolveAIActionData,
    ResolveAIActionResponse,
    RallyInsightsResponse,
    ConversationAnalysisData,
    ConversationAnalysisResponse,
    AIConversationHistoryResponse,
} from "./aiTypes";

//chat with rally ai
export const chatWithAi = async(
    chatData: ChatWithAIData
) => {
    return apiRequest<ChatWithAIResponse>("/api/ai/chat",
        {
            method: "POST",
            body: JSON.stringify(chatData),
        })
};

//confirm or reject an ai suggested action
export const resolveAIAction = async(rallyId: string, actionId: string, actionData: ResolveAIActionData
) => {return apiRequest<ResolveAIActionResponse>(
        `/api/ai/${rallyId}/actions/${actionId}`,
        {
            method: "POST",
            body: JSON.stringify(actionData),
        }
    );};


// Get Rally insights
export const getRallyInsights = async (
    rallyId: string
) => {
    return apiRequest<RallyInsightsResponse>(
        `/api/ai/${rallyId}/insights`
    );
};

// Analyze Rally conversation
export const analyzeConversation = async (
    rallyId: string,
    analysisData: ConversationAnalysisData = {}
) => {
    return apiRequest<ConversationAnalysisResponse>(
        `/api/ai/${rallyId}/conversation-analysis`,
        {
            method: "POST",
            body: JSON.stringify(analysisData),
        }
    );
};

export const getAIConversationHistory = async (rallyId: string) => {
    return apiRequest<AIConversationHistoryResponse>(
        `/api/ai/${rallyId}/history`
    );
};
