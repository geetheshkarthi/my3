import { useState } from "react";
import { startGoogleSignIn } from "./session";
import { card, message, primary, Problem } from "./ui";

/** Google checks who the person is; only people added under User management get in. */
export function Login({ problem }: { problem: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function signIn() {
    setBusy(true);
    try {
      await startGoogleSignIn(); // leaves the page
    } catch (e) {
      setError(message(e));
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className={`w-full max-w-sm space-y-4 ${card}`}>
        <img src="/logo-mark.png" alt="My3 Digital" className="h-10 w-auto" />
        <h1 className="font-semibold tracking-normal text-2xl">Admin sign in</h1>
        <Problem text={error || problem} />
        <button type="button" onClick={signIn} disabled={busy} className={`w-full ${primary}`}>{busy ? "Opening Google…" : "Sign in with Google"}</button>
      </div>
    </div>
  );
}
