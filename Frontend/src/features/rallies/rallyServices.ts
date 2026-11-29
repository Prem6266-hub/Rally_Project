import { apiRequest } from "../../services/api";

import type{
    RallyListResponse,
    RallyDetailsResponse,
    CreateRallyData,
    CreateRallyResponse,
    RallyMessageResponse,
    UpdateRallyResponse,
    UpdateRallyData,
} from "./rallyTypes";

// get all rallies belonging to the logged-in user
export const getRallies = async() => {
    return apiRequest<RallyListResponse>("/api/rally/rallies");
};

//create a new rally
export const createRally = async(rallyData: CreateRallyData) => {
    return apiRequest<CreateRallyResponse>("/api/rally/rallies",{method: "POST", body: JSON.stringify(rallyData),});
};

//get a specific rally with its members
export const getRallyById = async(rallyId: string) => {
    return apiRequest<RallyDetailsResponse>(`/api/rally/rallies/${rallyId}`);
};

//update rally
export const updateRally = async(rallyId: string, updateData: UpdateRallyData) => {
    return apiRequest<UpdateRallyResponse>(
        `/api/rally/rallies/${rallyId}`,{method: "PATCH", body: JSON.stringify(updateData),}
    );
};

//delete rally
export const deleteRally = async(rallyId: string) => {
    return apiRequest<RallyMessageResponse>(
        `/api/rally/rallies/${rallyId}`,{method: "DELETE"}
    )
}

//remove a rally member
export const removeRallyMember = async(rallyId: string,
    memberId: string
) => {
    return apiRequest<RallyMessageResponse>(`/api/rally/rallies/${rallyId}/members/${memberId}/remove`,{method: "DELETE"});
};

//leave a rally
export const leaveRally = async(rallyId: string) => {
    return apiRequest<RallyMessageResponse>(
        `/api/rally/rallies/${rallyId}/member/leave`,{method: "DELETE"}
    );
};