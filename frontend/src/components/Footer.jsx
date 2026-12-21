import { Link } from "react-router-dom";

const REPO = "https://github.com/MuhammadAnwar16/FactGuard-Multilingual-Fake-News-Detection-System";

export default function Footer() {
  return (
    <footer className="no-print border-t border-rule">
      <div className="mx-auto flex max-w-5xl flex-wrap justify-between gap-x-8 gap-y-3 px-4 py-6 text-sm text-soft sm:px-6">
        <p className="max-w-xl">
          FactGuard can be wrong. Read the sources before you share or act on a result, especially for health,
          legal or election claims.
        </p>
        <p className="flex gap-5">
          <Link to="/privacy" className="textlink">
            Privacy
          </Link>
          <a href={REPO} className="textlink">
            Source code
          </a>
        </p>
      </div>
    </footer>
  );
}
