import { apiRequest } from "../../services/api";

import type {
    CreateDecisionData,
    CreateDecisionResponse,
    GetDecisionsResponse,
    CastVoteData,
    CastVoteResponse,
    CloseDecisionResponse,
} from "./decisionTypes";

//create a decision inside a rally
export const createDecision = async(rallyId: string, decisionData: CreateDecisionData) => {
    return apiRequest<CreateDecisionResponse>(`/api/rally/decisions/${rallyId}/decisions`,{method: "POST", body: JSON.stringify(decisionData)})
};

//get all decision and their vote counts
export const getDecisions = async(rallyId: string) => {
    return apiRequest<GetDecisionsResponse>(`/api/rally/decisions/${rallyId}/decisions`)
};

//cast or change your vote
export const castVote = async(decisionId: string, voteData: CastVoteData) => {
    return apiRequest<CastVoteResponse>(`/api/rally/decisions/${decisionId}/vote`,
        {
            method: "POST",
            body: JSON.stringify(voteData),
        })
}

//close a decision
export const closeDecision = async(decisionId: string) => {
    return apiRequest<CloseDecisionResponse>(`/api/rally/decisions/${decisionId}/close`,
        {
            method: "PATCH",
        })
}