import { Hono } from "hono";

import login from "./login";
import refresh from "./refresh";
import logout from "./logout";
import me from "./me";
import signup from "./signup";
import verifyEmail from "./verify-email";
import resendVerification from "./resend-verification";
import resendVerificationByEmail from "./resend-verification-by-email";

const auth = new Hono();

auth.route("/signup", signup);
auth.route("/verify-email", verifyEmail);
auth.route("/resend-verification", resendVerification);
auth.route("/resend-verification-by-email", resendVerificationByEmail);
auth.route("/login", login);
auth.route("/refresh", refresh);
auth.route("/logout", logout);
auth.route("/me", me);

export default auth;