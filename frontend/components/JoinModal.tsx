"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { message, validateMeeting } from "@/lib/api";
import { useWorkplace } from "./UserProvider";
import Modal from "./Modal";
export default function JoinModal({
  initialCode = "",
  onClose,
}: {
  initialCode?: string;
  onClose: () => void;
}) {
  const { user, updateName } = useWorkplace(),
    router = useRouter();
  const [code, setCode] = useState(initialCode),
    [name, setName] = useState(user?.name || ""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <Modal
      title="Join meeting"
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          setBusy(true);
          setError("");
          try {
            if (name.trim() !== user?.name) await updateName(name.trim());
            const meeting = await validateMeeting(code);
            router.push("/meeting/" + meeting.meeting_code);
          } catch (err) {
            setError(message(err));
            setBusy(false);
          }
        }}
      >
        <label>
          Meeting ID or personal link name
          <input
            autoFocus
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Meeting ID or invite link"
          />
        </label>
        <label>
          Your name
          <input
            required
            maxLength={50}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <div className="form-buttons">
          <button type="button" disabled={busy} onClick={onClose}>
            Cancel
          </button>
          <button
            className="primary"
            disabled={busy || !code.trim() || !name.trim()}
          >
            {busy ? "Checking…" : "Join"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
