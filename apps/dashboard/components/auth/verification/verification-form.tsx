"use client";

import { useEffect, useState, type FormEvent } from "react";
import axios from "axios";
import Link from "next/link";
import { Typography } from "@workspace/ui/components/typography/typography";

import { authService } from "@/services/auth.service";
import { AuthLayout } from "@/components/theme/auth/auth-layout";
import { AuthCard } from "@/components/theme/auth/auth-card";
import { VerificationCode } from "./verification-code";

const TOKEN_KEY = "logifex.emailVerificationToken";
const EMAIL_KEY = "logifex.signupEmail";

export function VerificationForm() {
    const [token, setToken] = useState("");
    const [email, setEmail] = useState("");
    const [code, setCode] = useState("");
    const [loading, setLoading] = useState(false);
    const [resending, setResending] = useState(false);
    const [recovering, setRecovering] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [verified, setVerified] = useState(false);

    useEffect(() => {
        setToken(sessionStorage.getItem(TOKEN_KEY) ?? "");
        setEmail(sessionStorage.getItem(EMAIL_KEY) ?? "");
    }, []);

    async function handleVerify(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError("");
        setMessage("");

        if (!token) {
            setError("Verification session not found. Please sign up again or request a new verification email.");
            return;
        }

        if (!/^\d{6}$/.test(code)) {
            setError("Enter the six-digit verification code.");
            return;
        }

        setLoading(true);
        try {
            const response = await authService.verifyEmail({ token, code });
            setMessage(response.message || "Your email has been verified successfully.");
            setVerified(true);
            sessionStorage.removeItem(TOKEN_KEY);
            sessionStorage.removeItem(EMAIL_KEY);
        } catch (err) {
            if (axios.isAxiosError(err)) {
                setError(err.response?.data?.message ?? "Verification failed. Check the code and try again.");
            } else {
                setError("Something went wrong. Please try again.");
            }
        } finally {
            setLoading(false);
        }
    }

    async function handleRecoverByEmail() {
        setError("");
        setMessage("");

        if (!email.trim()) {
            setError("Enter the email address you used to create your account.");
            return;
        }

        setRecovering(true);
        try {
            const response = await authService.resendVerificationByEmail({
                email: email.trim(),
            });

            if (response.verificationToken) {
                sessionStorage.setItem(TOKEN_KEY, response.verificationToken);
                setToken(response.verificationToken);
                setCode("");
            }

            setMessage(response.message || "If an unverified account exists for that email, a verification code will be sent.");
        } catch (err) {
            if (axios.isAxiosError(err)) {
                setError(err.response?.data?.message ?? "Unable to request a new verification code. Please try again.");
            } else {
                setError("Something went wrong. Please try again.");
            }
        } finally {
            setRecovering(false);
        }
    }

    async function handleResend() {
        setError("");
        setMessage("");

        if (!token) {
            setError("Verification session not found. Please sign up again.");
            return;
        }

        setResending(true);
        try {
            const response = await authService.resendVerification({ token });

            if (response.verificationToken) {
                sessionStorage.setItem(TOKEN_KEY, response.verificationToken);
                setToken(response.verificationToken);
            }

            setMessage(response.message || "A new verification code has been requested. Check your inbox.");
            setCode("");
        } catch (err) {
            if (axios.isAxiosError(err)) {
                setError(err.response?.data?.message ?? "Unable to resend the verification code. Please try again.");
            } else {
                setError("Something went wrong. Please try again.");
            }
        } finally {
            setResending(false);
        }
    }

    return (
        <AuthLayout>
            <AuthCard>
                {verified ? (
                    <div className="flex flex-col items-center gap-5 text-center">
                        <Typography variant="heading-lg">Email verified</Typography>
                        <p className="text-sm text-muted-foreground">{message}</p>
                        <Link href="/login" className="font-medium underline underline-offset-4">
                            Continue to login
                        </Link>
                    </div>
                ) : (
                    <>
                        <div className="mb-7 flex flex-col items-center gap-3 text-center">
                            <Typography variant="heading-lg">Verify your email</Typography>
                            <p className="text-sm text-muted-foreground">
                                Enter the six-digit code sent to
                            </p>
                            {email ? (
                                <p className="text-sm font-medium">{email}</p>
                            ) : (
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(event) => setEmail(event.target.value)}
                                    placeholder="Enter your email address"
                                    autoComplete="email"
                                    className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                                    aria-label="Email address"
                                />
                            )}
                        </div>

                        <form onSubmit={handleVerify} className="space-y-4">
                            <VerificationCode
                                value={code}
                                onChange={setCode}
                                disabled={loading || !token}
                                loading={loading}
                            />

                            {error && (
                                <p role="alert" className="text-sm text-destructive">
                                    {error}
                                </p>
                            )}

                            {message && (
                                <p role="status" className="text-sm text-muted-foreground">
                                    {message}
                                </p>
                            )}

                        </form>

                        <div className="mt-6 flex flex-col items-center gap-3 text-center">
                            <p className="text-sm text-muted-foreground">
                                Didn't receive the code?
                            </p>
                            <button
                                type="button"
                                onClick={handleResend}
                                disabled={resending || recovering || loading || !token}
                                className="text-sm font-medium underline underline-offset-4 disabled:opacity-50"
                            >
                                {resending ? "Sending..." : "Resend verification code"}
                            </button>
                            <button
                                type="button"
                                onClick={handleRecoverByEmail}
                                disabled={recovering || resending || loading || !email.trim()}
                                className="text-sm font-medium underline underline-offset-4 disabled:opacity-50"
                            >
                                {recovering ? "Requesting..." : "Recover using email"}
                            </button>
                            <Link href="/login" className="text-sm text-muted-foreground underline underline-offset-4">
                                Back to login
                            </Link>
                        </div>
                    </>
                )}
            </AuthCard>
        </AuthLayout>
    );
}
