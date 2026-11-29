export type TaskStatus = "TODO" | "IN_PROGRESS" | "COMPLETED";

export interface Task {
    id: string;
    rally_id: string;
    title: string;
    description: string | null;
    status: TaskStatus;
    due_date: string | null;
    created_at: string;
    updated_at: string;
    assigned_to: string | null;
    assignee_name: string | null;
    assignee_email: string | null;
    created_by: string;
    creator_name: string;
}

export interface CreateTaskData {
    title: string;
    description?: string | null;
    assignedTo?: string | null;
    dueDate?: string | null;
}

export interface UpdateTaskData {
    title?: string;
    description?: string | null;
    assignedTo?: string | null;
    dueDate?: string | null;
    status?: TaskStatus;
}

export interface TaskFilters {
    status?: TaskStatus;
    assignedTo?: string;
    sortBy?: "due_date" | "created_at" | "title";
}

export interface CreateTaskResponse {
    status: string;
    message: string;
    data: {
        task: Task;
    };
}

export interface GetTasksResponse {
    status: string;
    count: number;
    data: {
        tasks: Task[];
    };
}

export interface UpdateTaskResponse {
    status: string;
    message: string;
    data: {
        task: Task;
    };
}

export interface DeleteTaskResponse {
    status: string;
    message: string;
}