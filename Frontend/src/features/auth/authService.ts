import { apiRequest } from "../../services/api";
import type {User, AuthResponse, ApiResponse} from "./authTypes";

export interface LoginCredentials {
    email: string;
    password: string;
}

export interface RegisterData{
    name: string;
    email: string;
    password: string;
}

//login
export function loginUser(credentials: LoginCredentials){
    return apiRequest<AuthResponse>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify(credentials),
    });
}

//register
export function registerUser(credentials: RegisterData){
    return apiRequest<AuthResponse>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify(credentials),
    })
} 

//get current user
export async function getCurrentUser(): Promise<User> {
    const response = await apiRequest<{
        status: String;
        data: {user: User};
    }>("/api/auth/me");

    return response.data.user;
}

//logout
export function logoutUser(){
    return apiRequest<ApiResponse>("/api/auth/logout",{method: "POST",});
}  