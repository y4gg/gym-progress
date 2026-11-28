import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { startEmailVerificationResendCooldown } from "@/lib/email-verification-rate-limit";
import { renderAppActionEmail, sendEmail } from "./email";
import { passkey } from "@better-auth/passkey";
import { magicLinkAuth, redirectPasswordlessSignIn } from "@/lib/magic-link";
import { genericOAuth } from "better-auth/plugins/generic-oauth";

const y4OidcCallbackURL =
  process.env.Y4_OIDC_CALLBACK_URL ??
  process.env.Y4_OIDC_REDIRECT_URI ??
  undefined;
const y4OidcClientSecret = process.env.Y4_OIDC_CLIENT_SECRET;

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    sendResetPassword: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: "Reset your password",
        html: renderAppActionEmail({
          actionLabel: "Reset password",
          actionUrl: url,
          body: "Use this link to choose a new password for your Gym Ladder account.",
          preview: "Reset your Gym Ladder password.",
          title: "Reset password",
        }),
        text: `Reset your Gym Ladder password: ${url}`,
      });
    },
  },
  user: {
    changeEmail: {
      enabled: true,
    },
    deleteUser: {
      enabled: true,
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: "Verify your email address",
        html: renderAppActionEmail({
          actionLabel: "Verify account",
          actionUrl: url,
          body: "Confirm this email address to finish setting up your Gym Ladder account and start syncing your workouts.",
          preview: "Verify your Gym Ladder email address.",
          title: "Verify email",
        }),
        text: `Verify your Gym Ladder email address: ${url}`,
      });
      await startEmailVerificationResendCooldown(user.email);
    },
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    },
  },
  hooks: { before: redirectPasswordlessSignIn },
  plugins: [
    passkey(),
    magicLinkAuth,
    ...(y4OidcClientSecret
      ? [
          genericOAuth({
            config: [
              {
                providerId: "y4",
                name: "Y4 Account",
                discoveryUrl:
                  "https://account.y4.gg/.well-known/openid-configuration",
                requireIdTokenVerification: true,
                clientId:
                  process.env.Y4_OIDC_CLIENT_ID ?? "y4_live_893833ce03",
                clientSecret: y4OidcClientSecret,
                tokenEndpointAuth: { method: "client_secret_basic" },
                scopes: ["openid", "profile", "email"],
                pkce: true,
                redirectURI: y4OidcCallbackURL,
              },
            ],
          }),
        ]
      : []),
  ],
});
