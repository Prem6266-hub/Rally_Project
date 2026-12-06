export interface Invitation {
    id: string;
    rally_id: string;
    status: string;
    created_at: string;
}

export interface ReceivedInvitation extends Invitation {
    rally_title: string;
    rally_description: string | null;
    invited_by_name: string;
    invited_by_email: string;
}

export interface SentInvitation {
    id: string;
    invitee_user_id: string;
    invitee_name: string;
    invitee_email: string;
    status: string;
    created_at: string;
    responded_at: string | null;
}

export interface Invitee {
    id: string;
    name: string;
    email: string;
}

export interface SendInvitationData {
    email: string;
}

export interface RespondInvitationData {
    action: "ACCEPT" | "REJECT";
}

export interface SendInvitationResponse {
    status: string;
    message: string;
    data: {
        invitation: Invitation & {
            invited_by_user_id: string;
        };
        invitee: Invitee;
    };
}

export interface ReceivedInvitationsResponse {
    status: string;
    count: number;
    data: {
        invitations: ReceivedInvitation[];
    };
}

export interface RespondInvitationResponse {
    status: string;
    message: string;
    data: {
        invitationId: string;
        rallyId: string;
        invitationStatus: "ACCEPTED" | "DECLINED";
    };
}

export interface SentInvitationsResponse {
    status: string;
    count: number;
    data: {
        invitations: SentInvitation[];
    };
}