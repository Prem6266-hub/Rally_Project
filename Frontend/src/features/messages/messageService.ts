import { apiRequest } from "../../services/api";

import type {
    SendMessageData,
    SendMessageResponse,
    GetMessagesResponse,
    MessageFilters,
    EditMessageData,
    EditMessageResponse,
    DeleteMessageResponse,
    CreateTaskFromMessageData,
    CreateTaskFromMessageResponse,
    CreateDecisionFromMessageData,
    CreateDecisionFromMessageResponse,
    MessageConversionStatusResponse,
} from "./messageTypes";

// Send a message inside a Rally
export const sendMessage = async (
    rallyId: string,
    messageData: SendMessageData
) => {
    return apiRequest<SendMessageResponse>(
        `/api/rally/chat/${rallyId}/post/message`,
        {
            method: "POST",
            body: JSON.stringify(messageData),
        }
    );
};

// Fetch messages with pagination
export const getMessages = async (
    rallyId: string,
    filters: MessageFilters = {}
) => {
    const queryParams = new URLSearchParams();

    if (filters.limit !== undefined) {
        queryParams.append("limit", String(filters.limit));
    }

    if (filters.before) {
        queryParams.append("before", filters.before);
    }

    const queryString = queryParams.toString();

    const endpoint = `/api/rally/chat/${rallyId}/messages/get${
        queryString ? `?${queryString}` : ""
    }`;

    return apiRequest<GetMessagesResponse>(endpoint);
};

// Edit an existing message
export const editMessage = async (
    messageId: string,
    messageData: EditMessageData
) => {
    return apiRequest<EditMessageResponse>(
        `/api/rally/chat/${messageId}/edit`,
        {
            method: "PATCH",
            body: JSON.stringify(messageData),
        }
    );
};

// Delete a message
export const deleteMessage = async (messageId: string) => {
    return apiRequest<DeleteMessageResponse>(
        `/api/rally/chat/${messageId}/delete`,
        {
            method: "DELETE",
        }
    );
};

// Convert a message into a task
export const createTaskFromMessage = async (
    messageId: string,
    taskData: CreateTaskFromMessageData
) => {
    return apiRequest<CreateTaskFromMessageResponse>(
        `/api/rally/chat/${messageId}/create-task`,
        {
            method: "POST",
            body: JSON.stringify(taskData),
        }
    );
};

// Convert a message into a decision
export const createDecisionFromMessage = async (
    messageId: string,
    decisionData: CreateDecisionFromMessageData
) => {
    return apiRequest<CreateDecisionFromMessageResponse>(
        `/api/rally/chat/${messageId}/create-decision`,
        {
            method: "POST",
            body: JSON.stringify(decisionData),
        }
    );
};

// Check whether a message has already been converted
export const getMessageConversionStatus = async (
    messageId: string
) => {
    return apiRequest<MessageConversionStatusResponse>(
        `/api/rally/chat/${messageId}/tsk_dczn_status`
    );
};