"use client";

import { Authenticated, AuthLoading, Unauthenticated } from "convex/react";
import { SignInButton } from "@clerk/nextjs";
import { UserSync } from "@/components/chat/UserSync";
import { PresenceSync } from "@/components/chat/PresenceSync";
import { Button } from "@/components/ui/button";

export default function ChatLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <AuthLoading>
        <div className="flex min-h-screen items-center justify-center">
          <div className="animate-pulse text-muted-foreground">Loading...</div>
        </div>
      </AuthLoading>
      <Unauthenticated>
        <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background">
          <h1 className="text-2xl font-semibold">Welcome to Chat</h1>
          <p className="text-muted-foreground">
            Sign in to start messaging
          </p>
          <SignInButton mode="modal">
            <Button>Sign In</Button>
          </SignInButton>
        </div>
      </Unauthenticated>
      <Authenticated>
        <UserSync />
        <PresenceSync />
        {children}
      </Authenticated>
    </>
  );
}
