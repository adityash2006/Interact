import Link from "next/link";

export default function NotFound() {
  return (
    <main className="not-found">
      <header><Link href="/" className="not-found-brand">Interact</Link></header>
      <div className="not-found-content">
        <span className="not-found-code">404</span>
        <h1>We couldn’t find that page.</h1>
        <p>Check the address or head back to the home page to find your way.</p>
        <Link href="/" className="not-found-link">Back to home</Link>
      </div>
    </main>
  );
}
