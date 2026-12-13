"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import Icon, { type IconName } from "./Icon";
import { useWorkplace } from "./UserProvider";
import Modal from "./Modal";
import { message } from "@/lib/api";
const Search = createContext("");
export const useSearch = () => useContext(Search);
export default function AppShell({ children }: { children: React.ReactNode }) {
  const { user, comingSoon, updateName, notify } = useWorkplace(),
    path = usePathname();
  const [query, setQuery] = useState(""),
    [menu, setMenu] = useState(false),
    [editing, setEditing] = useState(false),
    [name, setName] = useState(""),
    [saving, setSaving] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const profileButton = useRef<HTMLButtonElement>(null);
  const profileMenu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function closeOnOutsideClick(event: PointerEvent) {
      if (event.target instanceof Node &&
          !profileButton.current?.contains(event.target) &&
          !profileMenu.current?.contains(event.target)) {
        setMenu(false);
      }
    }
    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        search.current?.focus();
      }
      if (e.key === "Escape") setMenu(false);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const placeholder = (label: string, cls = "") => (
    <button className={cls} onClick={comingSoon}>
      {label}
    </button>
  );
  return (
    <Search.Provider value={query}>
      <div className="workplace">
        <header className="wp-nav">
          <Link href="/" className="brand">
            <b>Interact</b>
            <span>Workplace</span>
          </Link>
          
          <div className="search-tools">
            {(["left", "right", "history"] as const).map((n, i) => (
              <button
                key={n}
                aria-label={["Back", "Forward", "History"][i]}
                onClick={comingSoon}
              >
                <Icon name={n} size={16} />
              </button>
            ))}
          </div>
          <label className="wp-search">
            <Icon name="search" size={16} />
            <input
              aria-label="Search meetings"
              placeholder="Search  (Ctrl+K)"
              ref={search}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <div className="nav-end">
           
           
            {placeholder("Upgrade", "primary secondary")}
            <button aria-label="Notifications" onClick={comingSoon}>
              <Icon name="bell" />
            </button>
            <button
              ref={profileButton}
              className="user-avatar"
              aria-label="Profile menu"
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              {user?.name[0].toUpperCase()}
            </button>
            {menu && (
              <div ref={profileMenu} className="wp-menu profile-menu">
                <strong>{user?.name}</strong>
                <button
                  onClick={() => {
                    setMenu(false);
                    setName(user?.name || "");
                    setEditing(true);
                  }}
                >
                  Edit name
                </button>
                <button
                  onClick={() => {
                    setMenu(false);
                    comingSoon();
                  }}
                >
                  Settings
                </button>
              </div>
            )}
          </div>
        </header>
        <aside className="rail">
          {(
            [
              "Home",
              "Chat",
              "Calendar",
              "Contacts",
              "More",
              "Settings",
            ] as const
          ).map((label) =>
            label === "Home" ? (
              <Link
                key={label}
                className={path === "/home" ? "active" : ""}
                href="/home"
              >
                <Icon name="home" />
                {label}
              </Link>
            ) : (
              <button key={label} disabled={label !== "Settings"} onClick={comingSoon}>
                <Icon name={label.toLowerCase() as IconName} />
                {label}
              </button>
            ),
          )}
        </aside>
        <main className="wp-main">{children}</main>
      </div>
      {editing && (
        <Modal title="Edit name" onClose={() => setEditing(false)}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setSaving(true);
              try {
                await updateName(name.trim());
                setEditing(false);
              } catch (err) {
                notify(message(err));
              } finally {
                setSaving(false);
              }
            }}
          >
            <label>
              Your name
              <input
                required
                maxLength={50}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <button className="primary" disabled={saving || !name.trim()}>
              {saving ? "Saving…" : "Save"}
            </button>
          </form>
        </Modal>
      )}
    </Search.Provider>
  );
}
