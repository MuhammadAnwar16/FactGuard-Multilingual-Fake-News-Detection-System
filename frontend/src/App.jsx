import { Route, Routes } from "react-router-dom";

import Footer from "./components/Footer";
import Header from "./components/Header";
import Check from "./pages/Check";
import History from "./pages/History";
import Method from "./pages/Method";
import NotFound from "./pages/NotFound";
import Privacy from "./pages/Privacy";
import SignIn from "./pages/SignIn";

export default function App() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
        <Routes>
          <Route path="/" element={<Check />} />
          <Route path="/check/:id" element={<Check />} />
          <Route path="/history" element={<History />} />
          <Route path="/method" element={<Method />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/sign-in" element={<SignIn />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}
