import { createContext, useContext, useLayoutEffect, useState } from "react";
import * as authApi from "./api/auth.js";
import { setToken, setUnauthorizedHandler } from "./api/request.js";

const AuthContext = createContext(null);
const SESSION_KEY = "reading-list-session";

function readSession() {
  try {
    const saved = JSON.parse(localStorage.getItem(SESSION_KEY));
    if (typeof saved?.token === "string" && saved.token && saved.user?.id) {
      return { token: saved.token, user: saved.user };
    }
  } catch {
    // A malformed saved session is treated as signed out.
  }
  return null;
}

const initialSession = readSession();
setToken(initialSession?.token ?? null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(initialSession);
  const [sessionMessage, setSessionMessage] = useState("");

  function logout(message = "") {
    setToken(null);
    localStorage.removeItem(SESSION_KEY);
    setSession(null);
    setSessionMessage(message);
  }

  useLayoutEffect(() => {
    setUnauthorizedHandler(() => logout("Your session has expired"));
    return () => setUnauthorizedHandler(null);
  }, []);

  async function login(email, password) {
    const { token, user } = await authApi.login(email, password);
    const nextSession = { token, user };

    localStorage.setItem(SESSION_KEY, JSON.stringify(nextSession));
    setToken(token);
    setSession(nextSession);
    setSessionMessage("");
  }

  async function register(email, password) {
    return authApi.register(email, password);
  }

  return (
    <AuthContext.Provider
      value={{
        user: session?.user ?? null,
        token: session?.token ?? null,
        sessionMessage,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}