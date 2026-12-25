import { Link } from "react-router-dom";
import "./Login.css";
import "./RecoveryDesign.css";

export default function RecoveryDesign({ reset = false }) {
  return <div className="auth-page recovery-design">
    <div className="auth-card">
      <div className="auth-form">
        <Link to="/" className="auth-logo">
          <span className="auth-mark" aria-hidden="true">S</span>
          <span>SmartStay<small>HOTEL COLLECTION</small></span>
        </Link>
        <div className="auth-heading">
          <span className="auth-kicker">ACCOUNT ACCESS</span>
          <h1>{reset ? "Reset password." : "Forgot password?"}</h1>
          <p className="auth-subtitle">{reset ? "A preview of the new password screen." : "A preview of the account recovery screen."}</p>
        </div>
        <div className="recovery-fields" aria-label="Visual preview">
          {(reset ? ["New password", "Confirm password"] : ["Email address"]).map((label) =>
            <div className="recovery-field" key={label}>
              <span>{label}</span>
              <div className="recovery-placeholder" aria-hidden="true">
                {reset ? "••••••••" : "you@example.com"}
              </div>
            </div>)}
          <div className="recovery-action" aria-hidden="true">{reset ? "Update password" : "Send reset link"} <span>→</span></div>
        </div>
        <p className="recovery-note">Design preview only</p>
        <p className="auth-switch"><Link to="/login">← Back to login</Link></p>
        <p className="recovery-preview-link"><Link to={reset ? "/forgot-password" : "/reset-password"}>
          Preview {reset ? "forgot password" : "reset password"} screen
        </Link></p>
      </div>
      <div className="auth-image login-image">
        <div className="auth-image-badge"><span aria-hidden="true">✦</span> SmartStay</div>
        <div className="image-overlay">
          <span>WELCOME TO SMARTSTAY</span>
          <h2>Your stay awaits.</h2>
          <p>Return to your SmartStay experience.</p>
        </div>
      </div>
    </div>
  </div>;
}
