import { Link } from "react-router-dom";
import { Logo } from "@/components/Logo";

export const Footer = () => (
  <footer className="mt-auto bg-ink text-[#eceef5]">
    <div className="tibeb" aria-hidden="true" />
    <div className="container grid gap-10 py-14 md:grid-cols-[1.4fr_1fr]">
      <div className="max-w-sm space-y-4">
        <Logo size="md" className="[&>span:nth-child(2)]:text-white" />
        <p className="text-[0.95rem] leading-relaxed text-[#c5cadb]">
          Where Ethiopian coders talk tech: write about what you build, read what others learned, and answer each other.
        </p>
      </div>
      <nav className="grid grid-cols-2 gap-x-8 gap-y-3 self-start text-[0.95rem]" aria-label="Footer">
        <Link to="/explore" className="text-[#c5cadb] hover:text-white">Explore posts</Link>
        <Link to="/signup" className="text-[#c5cadb] hover:text-white">Start writing</Link>
        <Link to="/signin" className="text-[#c5cadb] hover:text-white">Sign in</Link>
        <Link to="/forgot-password" className="text-[#c5cadb] hover:text-white">Reset password</Link>
      </nav>
    </div>
    <div className="container">
      <p className="border-t border-white/10 py-6 text-sm text-[#a0a6bd]">© {new Date().getFullYear()} Weg Blog</p>
    </div>
  </footer>
);
