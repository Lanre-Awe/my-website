import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main" className="wrap missing">
      <h1>This page doesn’t exist.</h1>
      <p>It may have moved when the site was rebuilt.</p>
      <Link className="button" href="/">Go to the homepage</Link>
    </main>
  );
}
