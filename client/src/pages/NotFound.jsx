
import { Link } from "react-router-dom";
import { Home, AlertCircle } from "lucide-react";

export default function NotFound() {
  return (
    <main className="not-found-page">
      <AlertCircle size={55} />

      <h1>404 - Page Not Found</h1>

      <p>
        Sorry, the page you are looking for does not exist
        or may have been moved.
      </p>

      <Link to="/" className="not-found-link">
        <Home size={18} />
        Back to Home
      </Link>
    </main>
  );
}
