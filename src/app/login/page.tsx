import { login } from "../auth";
import { Orbit } from "lucide-react";
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <main className="login">
      <form className="glass" action={login}>
        <h2>
          <Orbit /> LifeOS
        </h2>
        <h1>Welcome back</h1>
        <p>Take a moment to plan your day.</p>
        <label>
          Username
          <input required autoComplete="username" name="username" />
        </label>
        <label>
          Password
          <input
            required
            type="password"
            autoComplete="current-password"
            name="password"
          />
        </label>
        {(await searchParams).error && (
          <p role="alert">
            Unable to sign in. Check your details and retry shortly.
          </p>
        )}
        <button className="primary">Sign in</button>
      </form>
    </main>
  );
}
