export type VoteType = "YES" | "NO" | "ABSTAIN";

export type DecisionStatus = "OPEN" | "CLOSED";

export interface Decision {
    id: string;
    rally_id: string;
    title: string;
    description: string | null;
    status: DecisionStatus;
    created_by: string;
    created_at: string;
    updated_at: string;
}

export interface DecisionWithVotes extends Decision {
    total_votes: number;
    yes_votes: number;
    no_votes: number;
    abstain_votes: number;
    my_vote: VoteType | null;
}

export interface CreateDecisionData {
    title: string;
    description?: string | null;
}

export interface CreateDecisionResponse {
    status: string;
    message: string;
    data: Decision;
}

export interface GetDecisionsResponse {
    status: string;
    count: number;
    data: DecisionWithVotes[];
}

export interface CastVoteData {
    vote: VoteType;
}

export interface DecisionVote {
    id: string;
    decision_id: string;
    user_id: string;
    vote: VoteType;
    created_at: string; 
}

export interface CastVoteResponse {
    status: string;
    message: string;
    data: DecisionVote;
}

export interface CloseDecisionResponse {
    status: string;
    message: string;
    data: Decision;
}