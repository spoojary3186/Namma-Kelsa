import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  ReactNode
} from "react";



// ─────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────

export interface User {

  token: string;

  role: "worker" | "customer";

  userId: number;

  name?: string;

  username?: string;

  email?: string;
}



interface AuthContextType {

  user: User | null;

  loading: boolean;

  isAuthenticated: boolean;

  login: (userData: User) => void;

  logout: () => void;

  updateUser: (
    updates: Partial<User>
  ) => void;
}



// ─────────────────────────────────────────────
// STORAGE KEY
// ─────────────────────────────────────────────

const AUTH_STORAGE_KEY =
  "namma_kelsa_auth";



// ─────────────────────────────────────────────
// CONTEXT
// ─────────────────────────────────────────────

const AuthContext =
  createContext<AuthContextType | undefined>(
    undefined
  );



// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────

const isValidUser = (
  data: any
): data is User => {

  return (
    data &&
    typeof data === "object" &&
    typeof data.token === "string" &&
    data.token.trim() !== "" &&
    (
      data.role === "worker" ||
      data.role === "customer"
    ) &&
    typeof data.userId === "number"
  );
};



const safelyParseUser = (
  value: string | null
): User | null => {

  if (!value) return null;



  try {

    const parsed =
      JSON.parse(value);



    return isValidUser(parsed)
      ? parsed
      : null;

  } catch {

    return null;
  }
};



// ─────────────────────────────────────────────
// PROVIDER
// ─────────────────────────────────────────────

export const AuthProvider = ({
  children
}: {
  children: ReactNode;
}) => {

  const [user, setUser] =
    useState<User | null>(null);

  const [loading, setLoading] =
    useState(true);



  // ───────────────────────────
  // RESTORE SESSION
  // ───────────────────────────

  useEffect(() => {

    let mounted = true;



    const restoreSession = () => {

      try {

        const stored =
          localStorage.getItem(
            AUTH_STORAGE_KEY
          );



        const parsedUser =
          safelyParseUser(stored);



        if (!mounted) return;



        if (parsedUser) {

          setUser(parsedUser);

        } else {

          localStorage.removeItem(
            AUTH_STORAGE_KEY
          );

          setUser(null);
        }

      } catch {

        localStorage.removeItem(
          AUTH_STORAGE_KEY
        );

        setUser(null);

      } finally {

        if (mounted) {

          setLoading(false);
        }
      }
    };



    restoreSession();



    return () => {
      mounted = false;
    };

  }, []);



  // ───────────────────────────
  // LOGIN
  // ───────────────────────────

  const login = (
    userData: User
  ) => {

    if (!isValidUser(userData)) {

      throw new Error(
        "Invalid authentication payload."
      );
    }



    setUser(userData);



    localStorage.setItem(

      AUTH_STORAGE_KEY,

      JSON.stringify(userData)
    );
  };



  // ───────────────────────────
  // LOGOUT
  // ───────────────────────────

  const logout = () => {

    setUser(null);



    localStorage.removeItem(
      AUTH_STORAGE_KEY
    );
  };



  // ───────────────────────────
  // UPDATE USER
  // ───────────────────────────

  const updateUser = (
    updates: Partial<User>
  ) => {

    setUser((prev) => {

      if (!prev) return null;



      const updatedUser = {
        ...prev,
        ...updates
      };



      localStorage.setItem(

        AUTH_STORAGE_KEY,

        JSON.stringify(updatedUser)
      );



      return updatedUser;
    });
  };



  // ───────────────────────────
  // CONTEXT VALUE
  // ───────────────────────────

  const value =
    useMemo<AuthContextType>(() => ({

      user,

      loading,

      isAuthenticated:
        !!user,

      login,

      logout,

      updateUser

    }), [
      user,
      loading
    ]);



  return (

    <AuthContext.Provider value={value}>

      {children}

    </AuthContext.Provider>
  );
};



// ─────────────────────────────────────────────
// HOOK
// ─────────────────────────────────────────────

export const useAuth = () => {

  const context =
    useContext(AuthContext);



  if (!context) {

    throw new Error(
      "useAuth must be used within AuthProvider"
    );
  }



  return context;
};