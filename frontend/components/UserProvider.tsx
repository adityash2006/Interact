"use client";
import { Fragment, createContext, useContext, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { api, message, userKey } from "@/lib/api";
import type { User } from "@/lib/types";
const Context = createContext<{
  user: User | null;
  updateName: (name: string) => Promise<void>;
  notify: (s: string) => void;
  comingSoon: () => void;
  profileError: string;
  retryProfile: () => void;
} | null>(null);
export function useWorkplace() {
  const ctx = useContext(Context);
  if (!ctx) throw new Error("Missing user provider");
  return ctx;
}
let pending: Promise<User> | undefined;
function loadUser() {
  return (pending ??= api
    .me()
    .then((user) => {
      localStorage.setItem(userKey, String(user.id));
      return user;
    })
    .finally(() => {
      pending = undefined;
    }));
}
export default function UserProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const path = usePathname();
  const [user, setUser] = useState<User | null>(null),
    [error, setError] = useState(""),
    [attempt, retry] = useState(0),
    [toast, setToast] = useState<{ text: string } | null>(null);
  useEffect(() => {
    let active = true;
    loadUser()
      .then((u) => {
        if (active) setUser(u);
      })
      .catch((e) => {
        if (active) setError(message(e));
      });
    return () => {
      active = false;
    };
  }, [attempt]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3500);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const notify = (text: string) => setToast({ text });
  return (
    <Context.Provider
      value={{
        user,
        updateName: async (name) => setUser(await api.rename(name)),
        notify,
        comingSoon: () => notify("Coming soon"),
        profileError: error,
        retryProfile: () => { setError(""); retry(n => n + 1); },
      }}
    >
      {path !== "/" && <span hidden data-workplace-route="" />}
      <Fragment key={path}>{children}</Fragment>
      {toast && (
        <div role="status" className="wp-toast">
          {toast.text}
        </div>
      )}
    </Context.Provider>
  );
}

export function ProfileGate({ children, meeting = false }: { children: React.ReactNode; meeting?: boolean }) {
  const { user, profileError, retryProfile } = useWorkplace();
  if (user) return children;
  return (
    <main className="wp-status">
      {profileError ? (
        <>
          <p role="alert">{profileError}</p>
          <button className="primary" onClick={retryProfile}>Retry</button>
        </>
      ) : meeting ? <p role="status" className="meeting-check">Checking meeting…</p> :
        <div className="skeleton" aria-label="Loading workplace" />}
    </main>
  );
}
