import api from "@/lib/api";

import type {
    LoginRequest,
    SignupRequest,
    SignupResponse,
    VerifyEmailRequest,
    ResendVerificationRequest,
    ResendVerificationByEmailRequest,
    VerificationResponse,
    LoginResponse,
    MeResponse,
    ApiResponse,
} from "@/types/auth";

class AuthService {
    async signup(data: SignupRequest) {
        const response = await api.post<SignupResponse>(
            "/auth/signup",
            data
        );

        return response.data;
    }


    async verifyEmail(data: VerifyEmailRequest) {
        const response = await api.post<VerificationResponse>(
            "/auth/verify-email",
            data
        );
        return response.data;
    }

    async resendVerification(data: ResendVerificationRequest) {
        const response = await api.post<VerificationResponse>(
            "/auth/resend-verification",
            data
        );
        return response.data;
    }

    async resendVerificationByEmail(data: ResendVerificationByEmailRequest) {
        const response = await api.post<VerificationResponse>(
            "/auth/resend-verification-by-email",
            data
        );
        return response.data;
    }

    async login(data: LoginRequest) {
        const response = await api.post<LoginResponse>(
            "/auth/login",
            data
        );

        return response.data;
    }

    async refresh() {
        const response = await api.post<LoginResponse>(
            "/auth/refresh"
        );

        return response.data;
    }

    async logout() {
        const response = await api.post<ApiResponse>(
            "/auth/logout"
        );

        return response.data;
    }

    async me() {
        const response = await api.get<MeResponse>(
            "/auth/me"
        );

        return response.data;
    }
}

export const authService = new AuthService();