import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { genericOAuth } from "better-auth/plugins/generic-oauth";

const y4OidcCallbackURL =
  process.env.Y4_OIDC_CALLBACK_URL ??
  process.env.Y4_OIDC_REDIRECT_URI ??
  undefined;

export const auth = betterAuth({
  advanced: {
    useSecureCookies: process.env.NODE_ENV === "production",
  },
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
  }),
  emailAndPassword: { enabled: false },
  disabledPaths: ["/delete-user", "/delete-user/callback"],
  onAPIError: { errorURL: "/login" },
  plugins: [
    genericOAuth({
      config: [
        {
          providerId: "y4",
          name: "Y4 Account",
          discoveryUrl:
            "https://account.y4.gg/.well-known/openid-configuration",
          requireIdTokenVerification: true,
          clientId: process.env.Y4_OIDC_CLIENT_ID as string,
          clientSecret: process.env.Y4_OIDC_CLIENT_SECRET as string,
          tokenEndpointAuth: { method: "client_secret_basic" },
          scopes: ["openid", "profile", "email"],
          pkce: true,
          redirectURI: y4OidcCallbackURL,
        },
      ],
    }),
  ],
});
