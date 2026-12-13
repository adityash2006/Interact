import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import "@fontsource/lato/latin-400.css";
import "@fontsource/lato/latin-700.css";
import "./workplace.css";
import MeetingTransition from "@/components/MeetingTransition";
import "./meeting-transition.css";
import UserProvider from "@/components/UserProvider";

export const metadata: Metadata = {
  title: "Interact | Meetings that bring us together",
  description:
    "Connect, collaborate, and make every meeting count with Interact.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <MeetingTransition>
        <Suspense
          fallback={
            <main className="wp-status">
              <div className="skeleton" aria-label="Loading workplace" />
            </main>
          }
        >
          <UserProvider>{children}</UserProvider>
        </Suspense>
        </MeetingTransition>
      </body>
    </html>
  );
}
