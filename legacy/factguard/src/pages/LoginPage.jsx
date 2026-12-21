import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { 
  Eye, 
  EyeOff, 
  Mail, 
  Lock, 
  User, 
  ShieldCheck, 
  CheckCircle, 
  XCircle,
  CheckCircle2,
  AlertCircle
} from "lucide-react";

const LoginPage = () => {
  // --- ORIGINAL STATE & LOGIC ---
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  
  // New state from design for the specific UI elements
  const [rememberMe, setRememberMe] = useState(false);
  const [toast, setToast] = useState(null);

  const { login, signup, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  // --- ORIGINAL VALIDATION FUNCTIONS ---
  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim()) return "Email is required";
    if (!emailRegex.test(email)) return "Please enter a valid email address";
    return "";
  };

  const validatePassword = (password) => {
    if (!password) return "Password is required";
    if (password.length < 8) return "Password must be at least 8 characters";
    if (!/(?=.*[a-z])/.test(password)) return "Password must contain at least one lowercase letter";
    if (!/(?=.*[A-Z])/.test(password)) return "Password must contain at least one uppercase letter";
    if (!/(?=.*\d)/.test(password)) return "Password must contain at least one number";
    if (!/(?=.*[@$!%*?&])/.test(password)) return "Password must contain at least one special character";
    return "";
  };

  const validateName = (name) => {
    if (!name.trim()) return "Name is required";
    if (name.trim().length < 2) return "Name must be at least 2 characters";
    if (name.trim().length > 50) return "Name must be less than 50 characters";
    if (!/^[a-zA-Z\s]+$/.test(name)) return "Name can only contain letters and spaces";
    return "";
  };

  const validateConfirmPassword = (password, confirmPassword) => {
    if (!confirmPassword) return "Please confirm your password";
    if (password !== confirmPassword) return "Passwords do not match";
    return "";
  };

  // Real-time validation handlers
  const handleBlur = (field) => {
    setTouched({ ...touched, [field]: true });
    validateField(field);
  };

  const validateField = (field) => {
    let newErrors = { ...errors };

    switch (field) {
      case "name":
        newErrors.name = validateName(name);
        break;
      case "email":
        newErrors.email = validateEmail(email);
        break;
      case "password":
        newErrors.password = validatePassword(password);
        if (!isLogin && confirmPassword) {
          newErrors.confirmPassword = validateConfirmPassword(password, confirmPassword);
        }
        break;
      case "confirmPassword":
        newErrors.confirmPassword = validateConfirmPassword(password, confirmPassword);
        break;
      default:
        break;
    }

    setErrors(newErrors);
  };

  const validateForm = () => {
    const newErrors = {};

    if (!isLogin) {
      newErrors.name = validateName(name);
    }
    newErrors.email = validateEmail(email);
    newErrors.password = validatePassword(password);
    
    if (!isLogin) {
      newErrors.confirmPassword = validateConfirmPassword(password, confirmPassword);
    }

    setErrors(newErrors);
    setTouched({ name: true, email: true, password: true, confirmPassword: true });

    return !Object.values(newErrors).some(error => error !== "");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate all fields
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

    try {
      if (!isLogin) {
        await signup(email, password, name);
      } else {
        await login(email, password);
      }
      
      // Success Feedback (Added from design)
      const message = isLogin
        ? { title: "Login Successful", subtitle: "Welcome back!" }
        : { title: "Account Created", subtitle: "You’re all set to explore!" };
      setToast(message);

      // Delay navigation slightly to show toast
      setTimeout(() => {
        setToast(null);
        navigate("/analyze");
      }, 1500);

    } catch (err) {
      console.error(err);
      
      // Display user-friendly error messages
      let errorMessage = "An error occurred. Please try again.";
      
      if (err.code === "auth/user-not-found") {
        errorMessage = "No account found with this email.";
      } else if (err.code === "auth/wrong-password") {
        errorMessage = "Incorrect password.";
      } else if (err.code === "auth/email-already-in-use") {
        errorMessage = "An account with this email already exists.";
      } else if (err.code === "auth/weak-password") {
        errorMessage = "Password is too weak.";
      } else if (err.code === "auth/invalid-email") {
        errorMessage = "Invalid email address.";
      } else if (err.code === "auth/network-request-failed") {
        errorMessage = "Network error. Please check your connection.";
      } else if (err.message) {
        errorMessage = err.message;
      }
      
      setErrors({ submit: errorMessage });
    } finally {
      if (!toast) setIsLoading(false); // Only stop loading if we aren't showing success
    }
  };

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    try {
      await loginWithGoogle();
      navigate("/analyze");
    } catch (err) {
      console.error(err);
      setErrors({ submit: "Google login failed. Please try again." });
    } finally {
      setIsLoading(false);
    }
  };

  const switchMode = () => {
    setIsLogin(!isLogin);
    setErrors({});
    setTouched({});
    setName("");
    setEmail("");
    setPassword("");
    setConfirmPassword("");
  };

  // Password strength indicator logic (Original logic, mapped to Design UI)
  const getPasswordStrength = () => {
    if (!password) return { strength: 0, label: "", color: "" };
    
    let strength = 0;
    if (password.length >= 8) strength++;
    if (password.length >= 12) strength++;
    if (/(?=.*[a-z])/.test(password)) strength++;
    if (/(?=.*[A-Z])/.test(password)) strength++;
    if (/(?=.*\d)/.test(password)) strength++;
    if (/(?=.*[@$!%*?&])/.test(password)) strength++;

    if (strength <= 2) return { strength, label: "Weak", color: "bg-red-500" };
    if (strength <= 4) return { strength, label: "Medium", color: "bg-yellow-500" };
    return { strength, label: "Strong", color: "bg-green-500" };
  };

  const passwordStrength = !isLogin ? getPasswordStrength() : null;

  // --- DESIGN HELPER FUNCTIONS ---
  
  const getBorderClass = (field, value) => {
    if (!touched[field]) return "border-[#2c2c2c]";
    if (errors[field]) return "border-red-500/50";
    // Only green if value is non-empty and valid (no error for this field)
    if (value && value.trim() !== "" && !errors[field]) return "border-green-500/50";
    return "border-[#2c2c2c]";
  };

  const getRightIcon = (field, value) => {
    if (!touched[field]) return null;
    if (errors[field])
      return <XCircle size={16} className="text-red-500 absolute right-3" />;
    if (value && value.trim() !== "" && !errors[field])
      return <CheckCircle size={16} className="text-green-500 absolute right-3" />;
    return null;
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#0a0a0a] text-white relative overflow-hidden">
      
      {/* Left Branding Section (From Design) */}
      <div className="hidden lg:flex flex-col justify-center items-start w-1/2 px-16 bg-gradient-to-br from-[#0f0f0f] via-[#151515] to-[#0a0a0a] relative overflow-hidden">
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-[radial-gradient(circle,_rgba(0,240,181,0.15)_0%,_transparent_70%)] blur-3xl"></div>
        <h1 className="text-4xl font-bold font-space mb-6">
          FactGuard <span className="text-[#00F0B5]">Secure Access</span>
        </h1>
        <p className="text-lg text-gray-400 max-w-md leading-relaxed">
          Protect yourself from misinformation with{" "}
          <span className="text-white font-medium">
            AI-powered fake news detection
          </span>
          . Log in securely and trust that your data is safe with our
          advanced protection.
        </p>
        <div className="mt-8 flex items-center gap-3 text-sm text-gray-400">
          <ShieldCheck size={22} className="text-[#00F0B5]" />
          <span>Trusted by students, researchers & professionals worldwide.</span>
        </div>
      </div>

      {/* Right Auth Card */}
      <div className="flex flex-1 items-center justify-center px-4 sm:px-6 py-8 sm:py-10 relative overflow-y-auto">
        <div className="w-full max-w-sm sm:max-w-md">
          
          {/* Mobile Heading */}
          <div className="text-center mb-6 lg:hidden">
            <h1 className="text-2xl sm:text-3xl font-bold font-space">
              FactGuard <span className="text-[#00F0B5]">Secure Access</span>
            </h1>
            <p className="text-xs sm:text-sm text-gray-400 mt-2 px-2">
              Protect yourself with AI-powered fake news detection.
            </p>
          </div>

          {/* Auth Card */}
          <div className="bg-[#0c0c0c]/60 backdrop-blur-md border border-[#2c2c2c] rounded-2xl p-6 sm:p-8 shadow-[0_8px_40px_rgba(0,255,255,0.06)] hover:shadow-[0_0_40px_rgba(0,240,181,0.15)] transition-all duration-300">
            <h2 className="text-2xl sm:text-3xl font-bold text-center text-white mb-6">
              {isLogin ? "Sign in" : "Create account"}
            </h2>

            {/* Global Submit Error Message */}
            {errors.submit && (
              <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg flex items-start gap-2">
                <AlertCircle size={18} className="text-red-500 mt-0.5 flex-shrink-0" />
                <p className="text-sm text-red-400">{errors.submit}</p>
              </div>
            )}

            {/* Google Login */}
            <button
              onClick={handleGoogleLogin}
              disabled={isLoading}
              className="w-full bg-[#111] text-white py-2 rounded-lg flex items-center justify-center gap-2 hover:bg-[#1a1a1a] transition mb-6 border border-[#2c2c2c] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <img
                src="https://www.svgrepo.com/show/475656/google-color.svg"
                alt="Google"
                className="w-5 h-5"
              />
              Continue with Google
            </button>

            <div className="relative text-center text-xs mb-6 text-white/50">
              <span className="bg-[#0c0c0c]/60 px-2 relative z-10">
                or {isLogin ? "Sign in" : "sign up"} with credentials
              </span>
              <div className="absolute left-0 top-1/2 w-full border-t border-[#2c2c2c] transform -translate-y-1/2" />
            </div>

            {/* Auth Form */}
            <form onSubmit={handleSubmit} className="space-y-4 text-white">
              
              {/* Name Field (Signup only) */}
              {!isLogin && (
                <div>
                  <label className="text-sm text-white/70">Full Name</label>
                  <div className={`flex items-center rounded-lg px-3 border ${getBorderClass("name", name)} relative transition-colors`}>
                    <User size={16} className="text-white/50 mr-2" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (touched.name) validateField("name");
                      }}
                      onBlur={() => handleBlur("name")}
                      placeholder="John Doe"
                      className="bg-transparent flex-1 py-2 text-sm focus:outline-none"
                    />
                    {getRightIcon("name", name)}
                  </div>
                  {touched.name && errors.name && (
                    <p className="text-red-500 text-xs mt-1">{errors.name}</p>
                  )}
                </div>
              )}

              {/* Email Field */}
              <div>
                <label className="text-sm text-white/70">Email</label>
                <div className={`flex items-center rounded-lg px-3 border ${getBorderClass("email", email)} relative transition-colors`}>
                  <Mail size={16} className="text-white/50 mr-2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (touched.email) validateField("email");
                    }}
                    onBlur={() => handleBlur("email")}
                    placeholder="you@example.com"
                    className="bg-transparent flex-1 py-2 text-sm focus:outline-none"
                  />
                  {getRightIcon("email", email)}
                </div>
                {touched.email && errors.email && (
                  <p className="text-red-500 text-xs mt-1">{errors.email}</p>
                )}
              </div>

              {/* Password Field */}
              <div>
                <label className="text-sm text-white/70">Password</label>
                <div className={`relative flex items-center rounded-lg px-3 border ${getBorderClass("password", password)} transition-colors`}>
                  <Lock size={16} className="text-white/50 mr-2" />
                  <input
                    type={showPass ? "text" : "password"}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (touched.password) validateField("password");
                    }}
                    onBlur={() => handleBlur("password")}
                    placeholder="••••••••"
                    className="bg-transparent flex-1 py-2 text-sm focus:outline-none pr-8"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute right-3 text-white/50 hover:text-white/80 transition"
                  >
                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {touched.password && errors.password && (
                  <p className="text-red-500 text-xs mt-1">{errors.password}</p>
                )}

                {/* Password Strength Indicator (Signup only) */}
                {!isLogin && password && (
                  <div className="mt-2">
                    <div className="w-full bg-[#1a1a1a] h-1 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${passwordStrength.color} transition-all duration-300`}
                        style={{ width: `${(passwordStrength.strength / 6) * 100}%` }}
                      />
                    </div>
                    <p className={`text-xs mt-1 ${
                      passwordStrength.label === "Weak" ? "text-red-400" :
                      passwordStrength.label === "Medium" ? "text-yellow-400" :
                      "text-green-400"
                    }`}>
                      {passwordStrength.label}
                    </p>
                  </div>
                )}
              </div>

              {/* Confirm Password (Signup only) */}
              {!isLogin && (
                <div>
                  <label className="text-sm text-white/70">Confirm Password</label>
                  <div className={`relative flex items-center rounded-lg px-3 border ${getBorderClass("confirmPassword", confirmPassword)} transition-colors`}>
                    <Lock size={16} className="text-white/50 mr-2" />
                    <input
                      type={showConfirmPass ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (touched.confirmPassword) validateField("confirmPassword");
                      }}
                      onBlur={() => handleBlur("confirmPassword")}
                      placeholder="Repeat password"
                      className="bg-transparent flex-1 py-2 text-sm focus:outline-none pr-8"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPass(!showConfirmPass)}
                      className="absolute right-3 text-white/50 hover:text-white/80 transition"
                    >
                      {showConfirmPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {touched.confirmPassword && errors.confirmPassword && (
                    <p className="text-red-500 text-xs mt-1">{errors.confirmPassword}</p>
                  )}
                </div>
              )}

              {/* Remember Me (UI from design, Logic non-functional for now as per request) */}
              {isLogin && (
                <div className="flex items-center justify-between text-sm">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={() => setRememberMe(!rememberMe)}
                      className="accent-[#00F0B5]"
                    />
                    Remember Me
                  </label>
                  <button type="button" className="text-[#00F0B5] hover:underline">
                    Forgot Password?
                  </button>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                className="w-full flex justify-center items-center gap-2 bg-gradient-to-r from-[#00F0B5] to-[#9B59B6] text-black font-semibold py-2 rounded-lg hover:scale-[1.01] transition shadow disabled:opacity-60 disabled:cursor-not-allowed"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <svg className="animate-spin h-5 w-5 text-black" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Processing...
                  </>
                ) : (
                  isLogin ? "Sign In" : "Sign Up"
                )}
              </button>
            </form>

            <p className="text-center text-sm text-white/60 mt-6">
              {isLogin ? "Don’t have an account?" : "Already have an account?"}{" "}
              <button
                type="button"
                onClick={switchMode}
                disabled={isLoading}
                className="text-[#00F0B5] hover:underline font-medium disabled:opacity-50"
              >
                {isLogin ? "Sign Up" : "Sign In"}
              </button>
            </p>

            <p className="text-center text-xs text-white/40 mt-4 px-2 sm:px-0">
              {isLogin ? (
                <>
                  <a href="/terms" className="underline hover:text-white/60">Terms of Service</a>{" "}
                  and{" "}
                  <a href="/privacy" className="underline hover:text-white/60">Privacy Policy</a>
                </>
              ) : (
                <>
                  By creating an account, you agree to the{" "}
                  <a href="/terms" className="underline hover:text-white/60">Terms of Service</a>{" "}
                  and{" "}
                  <a href="/privacy" className="underline hover:text-white/60">Privacy Policy</a>.
                </>
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-[#0c0c0c]/95 backdrop-blur-lg border border-[#2c2c2c] rounded-xl px-6 py-4 shadow-[0_8px_40px_rgba(0,240,181,0.15)] animate-fadeInUp z-50 transition-all duration-500">
          <p className="text-[#00F0B5] font-semibold text-sm flex items-center gap-2">
            <CheckCircle2 size={16} className="text-[#00F0B5]" />
            {toast.title}
          </p>
          <p className="text-gray-300 text-xs mt-1">{toast.subtitle}</p>
        </div>
      )}
    </div>
  );
};

export default LoginPage;