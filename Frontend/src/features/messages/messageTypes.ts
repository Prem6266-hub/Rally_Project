export interface Message {
    id: string;
    rally_id: string;
    sender_id: string;
    sender_name?: string;
    content: string;
    created_at: string;
    updated_at: string;
}

export interface SendMessageData {
    content: string;
}

export interface EditMessageData {
    content: string;
}

export interface SendMessageResponse {
    status: string;
    message: string;
    data: {
        message: Message;
    };
}

export interface GetMessagesResponse {
    status: string;
    count: number;
    data: {
        messages: Message[];
    };
}

export interface EditMessageResponse {
    status: string;
    message: string;
    data: {
        message: Message;
    };
}

export interface DeleteMessageResponse {
    status: string;
    message: string;
    data: {
        messageId: string;
        rallyId: string;
    };
}

export interface MessageFilters {
    limit?: number;
    before?: string;
}

export interface CreateTaskFromMessageData {
    title: string;
    description?: string | null;
    assignedTo?: string | null;
    dueDate?: string | null;
}

export interface CreateDecisionFromMessageData {
    title: string;
    description?: string | null;
}

export interface TaskConversion {
    id: string;
    title: string;
    status: string;
}

export interface DecisionConversion {
    id: string;
    title: string;
    status: string;
}

export interface MessageConversionStatusResponse {
    status: string;
    data: {
        task: TaskConversion | null;
        decision: DecisionConversion | null;
    };
}

export interface CreateTaskFromMessageResponse {
    status: string;
    message: string;
    data: {
        task: {
            id: string;
            rally_id: string;
            title: string;
            description: string | null;
            assigned_to: string | null;
            created_by: string;
            due_date: string | null;
            source_message_id: string;
        };
    };
}

export interface CreateDecisionFromMessageResponse {
    status: string;
    message: string;
    data: {
        decision: {
            id: string;
            rally_id: string;
            title: string;
            description: string | null;
            status: string;
            created_by: string;
            source_message_id: string;
        };
    };
}