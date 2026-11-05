
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import * as authService from "../services/authService.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function checkSession() {
      try {
        const current = await authService.currentUser();

        if (active) {
          setUser(current || null);
        }
      } catch (error) {
        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    checkSession();

    function expireSession() {
      setUser(null);
    }

    window.addEventListener("auth:expired", expireSession);

    return () => {
      active = false;
      window.removeEventListener("auth:expired", expireSession);
    };
  }, []);

  async function login(credentials) {
    const result = await authService.login(credentials);

    if (!result?.user) {
      throw new Error("Login response did not contain a user.");
    }

    setUser(result.user);
    return result.user;
  }

  async function register(details) {
    const result = await authService.register(details);

    if (!result?.user) {
      throw new Error("Registration response did not contain a user.");
    }

    setUser(result.user);
    return result.user;
  }

  async function logout() {
    try {
      await authService.logout();
    } finally {
      setUser(null);
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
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
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider."
    );
  }

  return context;
}
