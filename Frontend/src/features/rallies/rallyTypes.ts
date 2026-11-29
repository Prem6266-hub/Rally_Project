export interface Rally {
    id: string;
    title: string;
    description: string | null;
    status: string;
    created_by: string;
    created_at: string;
    updated_at: string;
}

export interface RallyListItem extends Rally {
    user_role: string;
    member_count: number;
}

export interface RallyMember {
    id: string;
    name: string;
    email: string;
    role: string;
}

export interface RallyDetails extends Rally {
    members: RallyMember[];
}

export interface CreateRallyData {
    title: string;
    description?: string | null;
}

export interface RallyListResponse {
    status: string;
    count: number;
    data: RallyListItem[];
}

export interface RallyDetailsResponse {
    status: string;
    data: RallyDetails;
}

export interface CreateRallyResponse {
    status: string;
    message: string;
    data: Rally;
}


// Common response for operations that return only a message
export interface RallyMessageResponse {
    status: string;
    message: string;
}

// Response for updating a Rally
export interface UpdateRallyResponse {
    status: string;
    message: string;
    data: Rally;
}

// Fields that can be updated
export interface UpdateRallyData {
    title?: string;
    description?: string | null;
}