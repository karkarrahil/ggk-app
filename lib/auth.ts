import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { dbConnect } from "@/lib/db";
import User from "@/models/User";
import Profile from "@/models/Profile";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, req) {
        if (!credentials?.email || !credentials?.password) return null;
        const email = credentials.email.toLowerCase().trim();

        // Rate limit by IP and by email separately: an IP limit stops a
        // single attacker hammering many accounts, an email limit stops a
        // distributed attack (many IPs) targeting one account.
        const ip = getClientIp(req);
        const [ipLimit, emailLimit] = await Promise.all([
          checkRateLimit(`login:ip:${ip}`, 20, 15 * 60 * 1000),
          checkRateLimit(`login:email:${email}`, 10, 15 * 60 * 1000),
        ]);
        if (!ipLimit.allowed || !emailLimit.allowed) {
          throw new Error("RateLimited");
        }

        await dbConnect();
        const user = await User.findOne({ email });
        if (!user) return null;

        const valid = await bcrypt.compare(
          credentials.password,
          user.passwordHash
        );
        if (!valid) return null;

        if (!user.emailVerified) {
          throw new Error("EmailNotVerified");
        }

        const profile = await Profile.findOne({ userId: user._id }).lean();

        return {
          id: user._id.toString(),
          email: user.email,
          profileComplete: Boolean(profile),
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        token.profileComplete = Boolean(user.profileComplete);
      }
      // Allow client to refresh profileComplete after onboarding (Phase 3).
      if (trigger === "update" && session?.profileComplete !== undefined) {
        token.profileComplete = Boolean(session.profileComplete);
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id;
        session.user.profileComplete = token.profileComplete;
      }
      return session;
    },
  },
};
