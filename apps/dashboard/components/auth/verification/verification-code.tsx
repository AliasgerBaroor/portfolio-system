
"use client";

import {
    useEffect,
    useRef,
    type ClipboardEvent,
    type KeyboardEvent,
} from "react";
import { AuthInput } from "@/components/theme/auth/auth-input";
import { AuthButton } from "@/components/theme/auth/auth-button";

export function VerificationCode({
    value,
    onChange,
    disabled,
    loading,
}: {
    value: string;
    onChange: (value: string) => void;
    disabled: boolean;
    loading: boolean;
}) {
    const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

    // Automatically focus the first input on page open/reload.
    useEffect(() => {
        if (!disabled) {
            inputRefs.current[0]?.focus();
        }
    }, [disabled]);

    function updateDigit(index: number, digit: string) {
        const digits = digit.replace(/\D/g, "");

        if (!digits) {
            const next = value.split("");
            next[index] = "";
            onChange(next.join("").slice(0, 6));
            return;
        }

        // Support OTP autofill or multiple digits entered at once.
        if (digits.length > 1) {
            const next = value.split("");
            digits.slice(0, 6 - index).split("").forEach((char, i) => {
                next[index + i] = char;
            });

            onChange(next.join("").slice(0, 6));
            inputRefs.current[Math.min(index + digits.length, 5)]?.focus();
            return;
        }

        const next = value.split("");
        next[index] = digits;
        onChange(next.join("").slice(0, 6));

        if (index < 5) {
            inputRefs.current[index + 1]?.focus();
        }
    }

    function handleKeyDown(
        index: number,
        event: KeyboardEvent<HTMLInputElement>
    ) {
        if (event.key === "Backspace") {
            event.preventDefault();

            const next = value.split("");

            if (next[index]) {
                next[index] = "";
            } else if (index > 0) {
                next[index - 1] = "";
            }

            onChange(next.join("").slice(0, 6));

            if (index > 0) {
                inputRefs.current[index - 1]?.focus();
            }

            return;
        }

        if (event.key === "ArrowLeft" && index > 0) {
            inputRefs.current[index - 1]?.focus();
        }

        if (event.key === "ArrowRight" && index < 5) {
            inputRefs.current[index + 1]?.focus();
        }
    }

    function handlePaste(event: ClipboardEvent<HTMLDivElement>) {
        event.preventDefault();

        const pasted = event.clipboardData
            .getData("text")
            .replace(/\D/g, "")
            .slice(0, 6);

        onChange(pasted);
        inputRefs.current[Math.min(pasted.length, 5)]?.focus();
    }

    return (
        <div
            className="grid grid-cols-[repeat(6,minmax(0,1fr))_auto] items-center gap-2"
            onPaste={handlePaste}
        >
            {Array.from({ length: 6 }, (_, index) => (
                <AuthInput
                    key={index}
                    ref={(element) => {
                        inputRefs.current[index] = element;
                    }}
                    id={`verification-code-${index + 1}`}
                    type="text"
                    inputMode="numeric"
                    autoComplete={index === 0 ? "one-time-code" : "off"}
                    value={value[index] ?? ""}
                    onChange={(event) =>
                        updateDigit(index, event.target.value)
                    }
                    onKeyDown={(event) => handleKeyDown(index, event)}
                    disabled={disabled}
                    maxLength={1}
                    radius="sm"
                    className="h-12 min-w-0 px-0 text-center text-lg"
                    aria-label={`Verification digit ${index + 1}`}
                />
            ))}

            <AuthButton
                type="submit"
                size="sm"
                disabled={disabled || loading || value.length !== 6}
            >
                {loading ? "Verifying..." : "Verify"}
            </AuthButton>
        </div>
    );
}
