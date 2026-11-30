
export class AuthError extends Error {
    constructor(
        message: string,
        public readonly statusCode: 401 | 403
    ) {
        super(message);

        this.name = "AuthError";
    }
}
