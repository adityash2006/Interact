import { CheckingMeeting } from "./MeetingTransition";
import Link from "next/link";
export default function MeetingStatus({
  error,
  retry,
}: {
  error: string;
  retry: () => void;
}) {
  return (
    <main className="wp-status">
      {error ? (
        <>
          <p role="alert">{error}</p>
          <div className="form-buttons">
            <button onClick={retry}>Retry</button>
            <Link className="primary" href="/home">
              Back to home
            </Link>
          </div>
        </>
      ) : (
        <CheckingMeeting />
      )}
    </main>
  );
}
