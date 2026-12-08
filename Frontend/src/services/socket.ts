import { io, type Socket } from "socket.io-client";

import type { Message } from "../features/messages/messageTypes";
import type { Task } from "../features/tasks/taskTypes";
import type { Decision } from "../features/decisions/decisionTypes";

interface JoinRoomResponse {
    success?: boolean;
    error?: string;
}

interface ServerToClientEvents {
    "new-message": (message: Message) => void;
    "message-updated": (message: Message) => void;
    "message-deleted": (data: { messageId: string; rallyId: string }) => void;
    "new-task": (task: Task) => void;
    "task-assigned": (task: Task) => void;
    "new-decision": (decision: Decision) => void;

    "member-joined": (data: {
        rallyId: string;
        userId: string;
    }) => void;

    "invitation-received": (invitation: unknown) => void;
}

interface ClientToServerEvents {
    "join-rally": (
        rallyId: string,
        callback: (response: JoinRoomResponse) => void
    ) => void;

    "leave-rally": (
        rallyId: string,
        callback: (response: JoinRoomResponse) => void
    ) => void;
}

const SOCKET_URL = import.meta.env.VITE_API_URL;

if (!SOCKET_URL) {
    throw new Error("VITE_API_URL is not configured");
}

export const socket: Socket<
    ServerToClientEvents,
    ClientToServerEvents
> = io(SOCKET_URL, {
    withCredentials: true,
    autoConnect: false,
});

// Connect to the backend
export const connectSocket = () => {
    if (!socket.connected) {
        socket.connect();
    }
};

// Disconnect from the backend
export const disconnectSocket = () => {
    if (socket.connected) {
        socket.disconnect();
    }
};

// Join a Rally room
export const joinRallyRoom = (rallyId: string): Promise<void> => {
    return new Promise((resolve, reject) => {
        if (!socket.connected) {
            return reject(new Error("Socket is not connected"));
        }

        socket.emit("join-rally", rallyId, (response) => {
            if (response.error) {
                return reject(new Error(response.error));
            }

            resolve();
        });
    });
};

// Leave a Rally room
export const leaveRallyRoom = (rallyId: string): Promise<void> => {
    return new Promise((resolve, reject) => {
        if (!socket.connected) {
            return reject(new Error("Socket is not connected"));
        }

        socket.emit("leave-rally", rallyId, (response) => {
            if (response.error) {
                return reject(new Error(response.error));
            }

            resolve();
        });
    });
};