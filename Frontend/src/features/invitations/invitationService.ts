import { apiRequest } from "../../services/api";

import type {
    SendInvitationData,
    SendInvitationResponse,
    ReceivedInvitationsResponse,
    RespondInvitationData,
    RespondInvitationResponse,
    SentInvitationsResponse,
} from "./invitationTypes";

// Send an invitation to an existing registered user
export const sendInvitation = async (
    rallyId: string,
    invitationData: SendInvitationData
) => {
    return apiRequest<SendInvitationResponse>(
        `/api/rally/invitations/${rallyId}/invitations`,
        {
            method: "POST",
            body: JSON.stringify(invitationData),
        }
    );
};

// Get invitations received by the logged-in user
export const getReceivedInvitations = async () => {
    return apiRequest<ReceivedInvitationsResponse>(
        "/api/rally/invitations/"
    );
};

// Accept or reject an invitation
export const respondToInvitation = async (
    invitationId: string,
    responseData: RespondInvitationData
) => {
    return apiRequest<RespondInvitationResponse>(
        `/api/rally/invitations/invitations/${invitationId}/respond`,
        {
            method: "PATCH",
            body: JSON.stringify(responseData),
        }
    );
};

// Get invitations sent for a particular Rally
export const getSentInvitations = async (rallyId: string) => {
    return apiRequest<SentInvitationsResponse>(
        `/api/rally/invitations/rallies/${rallyId}/invitations`
    );
};