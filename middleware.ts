import { auth } from "@/auth";
import { authConfig } from "./auth.config";
import NextAuth from "next-auth";

export default NextAuth(authConfig).auth;

// export default auth((req) => {
//   const isLoggedIn = !!req.auth;
//   const isDashboard = req.nextUrl.pathname.startsWith("/dashboard");

//   if (isDashboard && !isLoggedIn) {
//     return Response.redirect(new URL("/login", req.nextUrl.origin));
//   }
// });

export const config = {
  matcher: ["/dashboard/:path*"],
};
