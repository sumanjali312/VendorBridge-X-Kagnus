
import { UserRound, Mail, Phone, MapPin, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";

export default function Profile() {
  const { user } = useAuth();

  const initial = (user?.name || "U").charAt(0).toUpperCase();

  return (
    <div className="vb-page">
      <section className="vb-welcome">
        <div>
          <div className="vb-eyebrow">ACCOUNT SETTINGS</div>
          <h1>My Profile</h1>
          <p>View and manage your account information.</p>
        </div>
      </section>

      <section className="vb-profile-layout">
        <article className="vb-panel vb-profile-card">
          <div className="vb-profile-avatar">
            {initial}
          </div>

          <h2>{user?.name || "User"}</h2>
          <p>{user?.role || "Member"}</p>

          <div className="vb-profile-status">
            <ShieldCheck size={16} />
            Verified account session
          </div>
        </article>

        <article className="vb-panel">
          <div className="vb-panel-heading">
            <div>
              <h2>Personal Information</h2>
              <p>Your registered account details.</p>
            </div>
            <UserRound size={22} />
          </div>

          <div className="vb-profile-details">
            <div>
              <label>Full Name</label>
              <p>{user?.name || "Not available"}</p>
            </div>

            <div>
              <label>Email Address</label>
              <p><Mail size={15} /> {user?.email || "Not available"}</p>
            </div>

            <div>
              <label>Phone Number</label>
              <p><Phone size={15} /> {user?.phone || "Not provided"}</p>
            </div>

            <div>
              <label>Country</label>
              <p><MapPin size={15} /> {user?.country || "India"}</p>
            </div>

            <div>
              <label>Account Role</label>
              <p><ShieldCheck size={15} /> {user?.role || "Member"}</p>
            </div>
          </div>

          <p className="vb-profile-note">
            Profile editing and profile picture management will be
            connected to your account API in the next implementation step.
          </p>
        </article>
      </section>
    </div>
  );
}
