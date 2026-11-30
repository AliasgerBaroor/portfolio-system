export interface LoginRequest {
    email: string;
    password: string;
}

export interface User {
    id: string;
    email: string;
    username: string;
    displayName: string;
    fullName: string;
    avatar: string | null;
    role: "ADMIN" | "USER";
}

export interface LoginResponse {
    success: boolean;
    accessToken: string;
    user: User;
}

export interface MeResponse {
    success: boolean;
    user: User;
}

export interface ApiResponse {
    success: boolean;
    message?: string;
}

export interface SignupRequest {
    fullName: string;
    displayName: string;
    username: string;
    email: string;
    password: string;
}

export interface SignupResponse {
    success: boolean;
    message: string;
    user: Pick<User, "id" | "email" | "username" | "displayName">;
    verificationToken: string;
    verificationEmailSent: boolean;
}


export interface VerifyEmailRequest {
    token: string;
    code: string;
}

export interface ResendVerificationRequest {
    token: string;
}

export interface VerificationResponse {
    success: boolean;
    message: string;
    verificationToken?: string;
    verificationEmailSent?: boolean;
}


export interface ResendVerificationByEmailRequest {
    email: string;
}
