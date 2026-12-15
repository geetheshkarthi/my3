import { useState, type FormEvent } from "react";
import { requestCode, verifyCode } from "../../backend/auth.functions";
import { setSession } from "./session";
import { card, input, message, primary, Problem } from "./ui";

/** Step 1: username. Step 2: the code emailed to that user. */
export function Login({ onDone }: { onDone: () => void }) {
  const [username, setUsername] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"username" | "code">("username");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (step === "username") {
        await requestCode({ data: { username } });
        setStep("code");
      } else {
        setSession(await verifyCode({ data: { username, code: code.trim() } }));
        onDone();
      }
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <form onSubmit={submit} className={`w-full max-w-sm space-y-4 ${card}`}>
        <img src="/logo-mark.png" alt="My3 Digital" className="h-10 w-auto" />
        <h1 className="font-display text-2xl">Admin sign in</h1>
        <Problem text={error} />
        {step === "username" ? (
          <label className="block text-sm">Username
            <input key="u" autoFocus required autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} className={`${input} mt-1`} />
          </label>
        ) : (
          <>
            <p className="text-sm text-white/70">If <b>{username}</b> has an account, a code has been sent to its email address.</p>
            <label className="block text-sm">Code from the email
              <input key="c" autoFocus required inputMode="numeric" autoComplete="one-time-code" pattern="\d{6,10}" value={code} onChange={(e) => setCode(e.target.value)} className={`${input} mt-1 tracking-[0.4em]`} />
            </label>
          </>
        )}
        <button disabled={busy} className={`w-full ${primary}`}>{busy ? "Please wait…" : step === "username" ? "Next" : "Sign in"}</button>
        {step === "code" && <button type="button" onClick={() => { setStep("username"); setCode(""); setError(""); }} className="w-full text-sm text-white/60 hover:text-white">Use a different username</button>}
      </form>
    </div>
  );
}
