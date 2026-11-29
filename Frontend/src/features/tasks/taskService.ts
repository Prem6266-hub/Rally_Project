import { apiRequest } from "../../services/api";

import type {
    CreateTaskData,
    CreateTaskResponse,
    GetTasksResponse,
    UpdateTaskData,
    UpdateTaskResponse,
    DeleteTaskResponse,
    TaskFilters,
} from "./taskTypes";


//create a task inside a rally
export const createTask = async(rallyId: string, taskData: CreateTaskData) => {
    return apiRequest<CreateTaskResponse>(`/api/rally/tasks/${rallyId}/create`,{method: "POST", body: JSON.stringify(taskData)})
};

//get tasks belonging to a rally
export const getTasks = async(rallyId: string, filters: TaskFilters = {}) =>{
    const queryParams = new URLSearchParams();

    if(filters.status){
        queryParams.append("status", filters.status);
    }

    if (filters.assignedTo) {
        queryParams.append("assignedTo", filters.assignedTo);
    }

    if (filters.sortBy) {
        queryParams.append("sortBy", filters.sortBy);
    }

    const queryString = queryParams.toString();

    const endpoint = `/api/rally/tasks/rallies/${rallyId}/get${
        queryString ? `?${queryString}` : ""
    }`;

    return apiRequest<GetTasksResponse>(endpoint);
}

//update an existing task
export const updateTask = async(taskId: string, updateData: UpdateTaskData) => {
    return apiRequest<UpdateTaskResponse>(`/api/rally/tasks/${taskId}/update`,{method: "PATCH", body: JSON.stringify(updateData)})
};

// delete a Task
export const deleteTask = async(taskId:  string) => {
    return apiRequest<DeleteTaskResponse>(`/api/rally/tasks/${taskId}/delete`, {method: "DELETE"})
};