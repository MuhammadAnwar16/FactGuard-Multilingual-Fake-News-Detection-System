// src/pages/Contact.jsx
import React from "react";
import { toast } from "react-hot-toast";
import { Mail, Phone, MapPin, Send } from "lucide-react";

const ContactItem = ({ icon, title, line1, line2 }) => (
  <div className="flex items-start gap-4">
    <div className="text-primary text-xl">{icon}</div>
    <div>
      <p className="text-white font-semibold">{title}</p>
      <p className="text-muted">{line1}</p>
      {line2 && <p className="text-muted">{line2}</p>}
    </div>
  </div>
);

const Contact = () => {
  const handleSubmit = (e) => {
    e.preventDefault();
    toast.success("Message sent successfully!");
  };

  return (
    <section className="min-h-screen px-6 py-28 bg-[#0D0D0D] font-inter">
      <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-12 p-10 md:p-16 rounded-3xl bg-gradient-to-br from-[#1C1C1E] to-[#111] shadow-2xl border border-[#2C2C2E]">
        {/* Left: Contact Info */}
        <div className="flex flex-col justify-between">
          <div>
            <h2 className="text-4xl md:text-5xl font-space font-bold mb-6 text-white tracking-tight">
              Get in Touch
            </h2>
            <p className="text-muted text-base mb-10 max-w-md leading-relaxed">
              Questions, feedback, or partnership ideas? We’d love to hear from
              you. Reach out to us through any of the options below or send a
              direct message using the form.
            </p>

            <div className="space-y-6 text-sm">
              <ContactItem
                icon={<MapPin />}
                title="Location"
                line1="Lahore, Punjab"
                line2="Pakistan"
              />
              <ContactItem
                icon={<Mail />}
                title="Email us"
                line1="factguard.ai@gmail.com"
              />
              <ContactItem
                icon={<Phone />}
                title="Phone"
                line1="+92 300 1234567"
              />
            </div>
          </div>

          <p className="mt-10 text-xs text-muted">
            Available Mon–Fri, 9AM–6PM (PKT)
          </p>
        </div>

        {/* Right: Contact Form */}
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-6 bg-[#111] p-8 md:p-10 rounded-2xl shadow-lg"
        >
          <h3 className="text-2xl font-semibold text-white mb-6">
            Send a Message
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="text"
              placeholder="Full Name"
              required
              className="bg-[#1A1A1A] border border-[#333] rounded-lg px-4 py-3 text-sm placeholder-muted text-white focus:ring-2 focus:ring-primary focus:outline-none transition"
            />
            <input
              type="email"
              placeholder="Email Address"
              required
              className="bg-[#1A1A1A] border border-[#333] rounded-lg px-4 py-3 text-sm placeholder-muted text-white focus:ring-2 focus:ring-primary focus:outline-none transition"
            />
          </div>

          <textarea
            placeholder="Your Message..."
            rows="5"
            required
            className="bg-[#1A1A1A] border border-[#333] rounded-lg px-4 py-3 text-sm placeholder-muted text-white focus:ring-2 focus:ring-primary focus:outline-none transition"
          />

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-primary to-secondary text-black font-semibold px-6 py-3 rounded-xl shadow-lg hover:scale-105 transition transform"
          >
            <Send size={18} /> Send Message
          </button>
        </form>
      </div>
    </section>
  );
};

export default Contact;
