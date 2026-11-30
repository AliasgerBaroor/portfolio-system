"use client";

import { useState, type FormEvent } from "react";
import axios from "axios";
import Link from "next/link";

import { Typography } from "@workspace/ui/components/typography/typography";
import { authService } from "@/services/auth.service";
import type { SignupRequest } from "@/types/auth";
import { AuthLayout } from "@/components/theme/auth/auth-layout";
import { AuthCard } from "@/components/theme/auth/auth-card";
import { SignupFields } from "./signup-fields";
import { SignupSubmit } from "./signup-submit";

const initialValues: SignupRequest = {
    fullName: "",
    displayName: "",
    username: "",
    email: "",
    password: "",
};

export function SignupForm() {
    const [values, setValues] = useState(initialValues);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [verificationReady, setVerificationReady] = useState(false);

    function updateField(field: keyof SignupRequest, value: string) {
        setValues((current) => ({ ...current, [field]: value }));
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError("");
        setSuccess("");

        const fullName = values.fullName.trim();
        const displayName = values.displayName.trim();
        const username = values.username.trim().toLowerCase();
        const email = values.email.trim().toLowerCase();

        if (fullName.length < 2 || fullName.length > 100 ||
            displayName.length < 2 || displayName.length > 50) {
            setError("Please enter a valid full name and display name.");
            return;
        }

        if (!/^[a-z0-9_]{3,30}$/.test(username)) {
            setError("Username must be 3–30 characters and contain only letters, numbers, and underscores.");
            return;
        }

        if (values.password.length < 8 || values.password.length > 128) {
            setError("Password must be between 8 and 128 characters.");
            return;
        }

        setLoading(true);

        try {
            const response = await authService.signup({
                fullName,
                displayName,
                username,
                email,
                password: values.password,
            });

            try {
                sessionStorage.setItem("logifex.emailVerificationToken", response.verificationToken);
                sessionStorage.setItem("logifex.signupEmail", response.user.email);
                setVerificationReady(true);
            } catch {
                setVerificationReady(false);
            }

            setSuccess(response.message);
        } catch (err) {
            if (axios.isAxiosError(err)) {
                const data = err.response?.data as
                    | { message?: string; errors?: { fieldErrors?: Record<string, string[]> } }
                    | undefined;

                const fieldErrors = data?.errors?.fieldErrors;
                const firstFieldError = fieldErrors
                    ? Object.values(fieldErrors).flat()[0]
                    : undefined;

                setError(data?.message ?? firstFieldError ??
                    "Unable to create your account. Please check your details and try again.");
            } else {
                setError("Something went wrong. Please try again.");
            }
        } finally {
            setLoading(false);
        }
    }

    return (
        <AuthLayout>
            <AuthCard>
                {success ? (
                    <div className="flex flex-col items-center gap-5 text-center">
                        <Typography variant="heading-lg">Check your email</Typography>
                        <p className="text-sm text-muted-foreground">{success}</p>
                        <p className="text-sm text-muted-foreground">{values.email}</p>
                        {verificationReady && (
                            <Link href="/verify-email" className="font-medium underline underline-offset-4">
                                Enter verification code
                            </Link>
                        )}
                        {!verificationReady && (
                            <p className="text-sm text-destructive">
                                Verification details could not be retained. Please contact support.
                            </p>
                        )}
                    </div>
                ) : (
                    <>
                        <div className="mb-7 flex flex-col items-center gap-2 text-center">
                            <Typography variant="heading-lg">Create your account</Typography>
                                <Typography variant="body-xl" className="text-muted-foreground">
                                Get started with Logifex
                            </Typography>
                        </div>

                        <form onSubmit={handleSubmit}>
                            <SignupFields values={values} onChange={updateField} disabled={loading} />

                            {error && (
                                <p role="alert" className="mt-4 text-sm text-destructive">
                                    {error}
                                </p>
                            )}

                            <div className="mt-4">
                                <SignupSubmit loading={loading} />
                            </div>
                        </form>

                        <p className="mt-6 text-center text-sm text-muted-foreground">
                            Already have an account?{" "}
                            <Link href="/login" className="font-medium text-foreground underline underline-offset-4">
                                Log in
                            </Link>
                        </p>
                    </>
                )}
            </AuthCard>
        </AuthLayout>
    );
}
