// src/pages/NotFound.jsx
import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4 text-center dark:bg-gray-900">
      <h1 className="text-6xl font-bold text-primary-600">404</h1>
      <p className="mt-2 text-lg text-gray-600 dark:text-gray-300">Page not found.</p>
      <Link to="/" className="btn-primary mt-6">
        Go Home
      </Link>
    </div>
  );
}
