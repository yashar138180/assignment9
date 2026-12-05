import { useState } from "react";
import { Navigate, useLocation } from "react-router";
import { useAuth } from "../AuthContext.jsx";

export default function LoginPage() {
  const { token, login, register, sessionMessage } = useAuth();
  const location = useLocation();
  const [registering, setRegistering] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setPending(true);
    setError("");

    try {
      if (registering) {
        await register(email, password);
        setRegistering(false);
      }
      await login(email, password);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setPending(false);
    }
  }

  if (token) {
    return <Navigate to={location.state?.from ?? "/"} replace />;
  }

  return (
    <main>
      <h1>{registering ? "Create account" : "Log in"}</h1>
      {sessionMessage && <p role="status">{sessionMessage}</p>}
      {error && <p role="alert">{error}</p>}

      <form onSubmit={handleSubmit}>
        <label>
          Email
          <input
            type="email"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </label>
        <label>
          Password
          <input
            type="password"
            autoComplete={registering ? "new-password" : "current-password"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </label>
        <button type="submit" disabled={pending}>
          {pending ? "Please wait…" : registering ? "Register" : "Log in"}
        </button>
      </form>

      <button
        type="button"
        disabled={pending}
        onClick={() => {
          setRegistering(!registering);
          setPassword("");
          setError("");
        }}
      >
        {registering ? "Back to login" : "Create an account"}
      </button>
    </main>
  );
}