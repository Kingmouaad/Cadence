import { createAuthClient } from "better-auth/react";

/** Browser side of Better Auth. It calls /api/auth, where rate limits apply. */
export const authClient = createAuthClient();
