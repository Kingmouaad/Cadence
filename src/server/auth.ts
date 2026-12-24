import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError } from "better-auth/api";
import { personName } from "@/lib/validation";
import { db } from "./db";
import { createWorkspace } from "./workspaces";

export const auth = betterAuth({
  database: prismaAdapter(db, { provider: "postgresql" }),
  emailAndPassword: { enabled: true, minPasswordLength: 8, maxPasswordLength: 128 },
  // Profile changes go through our own validated server action, not this open endpoint.
  disabledPaths: ["/update-user", "/change-email", "/delete-user"],
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const name = personName.safeParse(user.name);
          if (!name.success) throw new APIError("BAD_REQUEST", { message: name.error.issues[0].message });
          return { data: { ...user, name: name.data, image: null } };
        },
        // Every new account starts with its own empty workspace.
        after: async (user) => {
          await createWorkspace(user.id, `${user.name.split(" ")[0]}'s workspace`);
        },
      },
    },
  },
});
