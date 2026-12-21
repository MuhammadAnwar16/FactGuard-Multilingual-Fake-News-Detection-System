import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div>
      <h1 className="text-4xl">Page not found</h1>
      <p className="mt-4">
        <Link to="/" className="textlink">
          Check a claim
        </Link>
      </p>
    </div>
  );
}
