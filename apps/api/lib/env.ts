import "dotenv/config";
import type { SignOptions } from "jsonwebtoken";

function required(name: string) {
    const value = process.env[name];

    if (!value) {
        throw new Error(`Missing environment variable: ${name}`);
    }

    return value;
}

export const env = {
    SUPABASE_URL: required("SUPABASE_URL"),
    SUPABASE_SECRET_KEY: required("SUPABASE_SECRET_KEY"),
    DATABASE_URL: required("DATABASE_URL"),
    
    JWT_ACCESS_SECRET: required("JWT_ACCESS_SECRET"),
    JWT_REFRESH_SECRET: required("JWT_REFRESH_SECRET"),

    ACCESS_TOKEN_EXPIRES_IN:
        (process.env.ACCESS_TOKEN_EXPIRES_IN ??
            "15m") as SignOptions["expiresIn"],

    REFRESH_TOKEN_EXPIRES_IN:
        (process.env.REFRESH_TOKEN_EXPIRES_IN ??
            "30d") as SignOptions["expiresIn"],

    REFRESH_TOKEN_EXPIRES_RAW:
        process.env.REFRESH_TOKEN_EXPIRES_IN ?? "30d",

    FRONTEND_URL: required("FRONTEND_URL"),

    CLIENT_PASSWORD_ENCRYPTION_KEY: required("CLIENT_PASSWORD_ENCRYPTION_KEY"),

    SUPABASE_STORAGE_BUCKET: required("SUPABASE_STORAGE_BUCKET"),
    ASSET_STORAGE_PROVIDER: process.env.ASSET_STORAGE_PROVIDER ?? "supabase",
    
    CRON_SECRET: required("CRON_SECRET"),

    RESEND_API_KEY: required("RESEND_API_KEY"),
    EMAIL_FROM: required("EMAIL_FROM"),
    EMAIL_VERIFICATION_SECRET: required("EMAIL_VERIFICATION_SECRET"),
    JWT_EMAIL_VERIFICATION_SECRET: required("JWT_EMAIL_VERIFICATION_SECRET"),

    UPSTASH_REDIS_REST_URL: required("UPSTASH_REDIS_REST_URL"),
    UPSTASH_REDIS_REST_TOKEN: required("UPSTASH_REDIS_REST_TOKEN"),
};