export interface User{
    id: string;
    name: string;
    email: string;
    created_at?: string;
}

export interface AuthResponse{
    status: string;
    message: string;
    data: {
        user:User;
    };
}

export interface ApiResponse{
    status: string;
    message: string;
}