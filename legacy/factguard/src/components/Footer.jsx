/* eslint-disable no-unused-vars */
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Github, Twitter, Linkedin } from "lucide-react";

const navigation = [
  {
    title: "Product",
    links: [
      { title: "About", href: "/about" },
      { title: "Analyze", href: "/analyze" },
      { title: "How It Works", href: "/how-it-works" },
      { title: "Features", href: "/" },
    ],
  },
  {
    title: "Resources",
    links: [
      { title: "API Docs", href: "#" },
      { title: "Help Center", href: "#" },
      { title: "Blog", href: "#" },
    ],
  },
  {
    title: "Company",
    links: [
      { title: "Contact", href: "/contact" },
      { title: "Terms", href: "/terms" },
      { title: "Privacy Policy", href: "/privacy" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="bg-background text-text mt-24">
      <div className="max-w-7xl mx-auto px-6 md:px-12 py-16">
        {/* Top section: logo + social */}
        <div className="flex flex-col lg:flex-row justify-between items-center gap-6">
          <h1 className="text-5xl md:text-6xl font-space font-extrabold tracking-tight text-white">
            FactGuard
          </h1>
          <div className="flex gap-6 text-white text-lg">
            <a href="#" className="hover:text-electricTeal transition-all duration-300">
              <Github size={22} />
            </a>
            <a href="#" className="hover:text-electricTeal transition-all duration-300">
              <Linkedin size={22} />
            </a>
            <a href="#" className="hover:text-electricTeal transition-all duration-300">
              <Twitter size={22} />
            </a>
          </div>
        </div>

        {/* Divider */}
        <div className="mt-12 h-px bg-white/10" />

        {/* Navigation grids */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-12 mt-12">
          {navigation.map((section) => (
            <div key={section.title}>
              <h4 className="text-sm font-semibold text-white uppercase mb-4 tracking-wide">
                {section.title}
              </h4>
              <ul className="space-y-2">
                {section.links.map((link) => (
                  <li key={link.href}>
                    {link.href.startsWith("/") ? (
                      <Link
                        to={link.href}
                        className="text-sm text-neutral-400 hover:text-electricTeal transition-all duration-300"
                      >
                        {link.title}
                      </Link>
                    ) : (
                      <a
                        href={link.href}
                        className="text-sm text-neutral-400 hover:text-electricTeal transition-all duration-300"
                      >
                        {link.title}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Animated Big Name */}
        <div className="mt-2 border-t border-white/10 text-center">
          <motion.h1
            initial="hidden"
            whileInView="visible"
            viewport={{ once: false, amount: 0.5 }}
            transition={{ staggerChildren: 0.1 }}
            className="font-space text-[15vw] md:text-[10vw] font-extrabold tracking-tighter text-white/10 select-none"
          >
            {"FACTGUARD".split("").map((char, index) => (
              <motion.span
                key={index}
                variants={{
                  hidden: { color: "rgba(255, 255, 255, 0.05)" },
                  visible: {
                    color: [
                      "rgba(255, 255, 255, 0.05)",
                      "#00F0B5",
                      "rgba(255, 255, 255, 0.05)",
                    ],
                    transition: { duration: 1.5, ease: "easeInOut" },
                  },
                }}
              >
                {char}
              </motion.span>
            ))}
          </motion.h1>
        </div>

        {/* Bottom */}
        <div className=" flex flex-col sm:flex-row justify-between items-center border-t border-white/10 pt-2 text-xs text-neutral-500">
          <p>© {new Date().getFullYear()} FactGuard. All rights reserved.</p>
          <div className="flex gap-6 mt-2 sm:mt-0">
            <Link to="/privacy" className="hover:text-electricTeal transition-all duration-300">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-electricTeal transition-all duration-300">
              Terms & Conditions
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
