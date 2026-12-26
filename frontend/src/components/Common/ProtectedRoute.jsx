import { SMARTSTAY_API_BASE } from "../../apiBase.js";

import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";

export default function ProtectedRoute({ allowedRoles = [] }) {
  const location = useLocation();
  const [status, setStatus] = useState("checking");
  const [role, setRole] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function verifyAuth() {
      const token = localStorage.getItem("token");

      if (!token) {
        setStatus("unauthenticated");
        return;
      }

      try {
        const response = await fetch(
          (SMARTSTAY_API_BASE + "/api/auth/check"),
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            signal: controller.signal,
          }
        );

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          localStorage.removeItem("token");
          setStatus("unauthenticated");
          return;
        }

        const savedUser = JSON.parse(localStorage.getItem("user") || "{}");
        setRole(String(data.user?.role || savedUser.role || "").toLowerCase());
        setStatus("authenticated");
      } catch (error) {
        if (error.name !== "AbortError") {
          // Network failure is not proof that the token is invalid.
          setStatus("error");
        }
      }
    }

    verifyAuth();

    return () => controller.abort();
  }, []);

  if (status === "checking") {
    return <div className="auth-check-loading">Checking authentication...</div>;
  }

  if (status === "unauthenticated") {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    );
  }

  if (status === "error") {
    return (
      <div className="auth-check-loading">
        Unable to verify your session. Check that the backend is running and
        try again.
        <button onClick={() => window.location.reload()}>
          Retry
        </button>
      </div>
    );
  }

  if (allowedRoles.length && !allowedRoles.includes(role)) {
    const destination = role === "manager" || role === "admin" ? "/Mdashboard" : "/dashboard";
    return <Navigate to={destination} replace />;
  }

  return <Outlet />;
}
