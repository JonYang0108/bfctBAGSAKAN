import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { authApi, setAuthToken } from "@/integrations/mongodb/client";
import { toast } from "sonner";
import {
  Mail,
  Lock,
  User,
  UserPlus,
  Loader2,
  Phone,
  MapPin,
  Calendar,
  CheckCircle,
} from "lucide-react";
import InputField from "./InputField";
import FileUploadField, { type UploadedFile } from "./FileUploadField";
import { sendWelcomeEmail } from "@/services/emailService";

interface RegisterFormProps {
  onSwitchToLogin?: () => void;
}

const RegisterForm = ({ onSwitchToLogin }: RegisterFormProps) => {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [birthdate, setBirthdate] = useState("");
  const [address, setAddress] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [idFiles, setIdFiles] = useState<UploadedFile[]>([]);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const age = useMemo(() => {
    if (!birthdate) return "";
    const today = new Date();
    const bd = new Date(birthdate);
    let a = today.getFullYear() - bd.getFullYear();
    const m = today.getMonth() - bd.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < bd.getDate())) a--;
    return a >= 0 ? String(a) : "";
  }, [birthdate]);

  const clearError = (key: string) =>
    setErrors((e) => ({ ...e, [key]: undefined }));

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!fullName.trim()) errs.fullName = "Full name is required";
    if (!email.trim()) errs.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      errs.email = "Invalid email format";
    if (!birthdate) errs.birthdate = "Birthdate is required";
    if (!address.trim()) errs.address = "Address is required";
    if (!contactNumber.trim())
      errs.contactNumber = "Contact number is required";
    else if (!/^[\d\s+()-]{7,15}$/.test(contactNumber))
      errs.contactNumber = "Invalid phone format";
    if (!password) errs.password = "Password is required";
    else if (password.length < 6) errs.password = "Min 6 characters";
    if (password !== confirmPassword)
      errs.confirmPassword = "Passwords do not match";
    if (idFiles.length < 2) errs.idFiles = "Please upload 2 valid IDs";
    if (!agreeTerms)
      errs.agreeTerms = "You must agree to the Terms & Privacy Policy";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    // Early guard to prevent double submit
    if (loading) return;

    if (!validate()) return;

    setLoading(true);
    try {
      // 1. Register with MongoDB API (creates user_auth, profile, and vendor_request in one call)
      await authApi.register({
        email: email.trim(),
        password,
        fullName: fullName.trim(),
        phone: contactNumber.trim(),
        address: address.trim(),
      });

      // Note: File uploads are handled separately after admin approval
      // For registration, we store the files locally or skip for now
      // The backend creates a pending profile and vendor request automatically

      // 2. Send welcome/confirmation email (async - won't block registration)
      try {
        await sendWelcomeEmail({
          to: email.trim(),
          fullName: fullName.trim(),
        });
      } catch (emailError) {
        // Log but don't fail registration if email fails
        console.error("Failed to send welcome email:", emailError);
      }

      // 3. Clear auth state (sign out equivalent for MongoDB)
      setAuthToken(null);
      setSubmitted(true);
    } catch (err) {
      // Handle specific error types
      if (err instanceof Error) {
        const errorMessage = err.message.toLowerCase();

        if (errorMessage.includes("email already")) {
          toast.error("Email is already registered");
        } else if (errorMessage.includes("rate limit")) {
          toast.error(
            "Too many requests. Please wait a few seconds and try again.",
          );
        } else {
          toast.error(err.message || "Something went wrong. Please try again.");
        }
      } else {
        toast.error("Something went wrong. Please try again.");
      }
    }
    setLoading(false);
  };

  if (submitted) {
    return (
      <div className="text-center py-8">
        <CheckCircle className="h-16 w-16 text-primary mx-auto mb-4" />
        <h2 className="font-display text-2xl font-bold text-foreground mb-2">
          Account Request Submitted
        </h2>
        <p className="text-muted-foreground text-sm mb-6 max-w-sm mx-auto">
          Your account request is under review. Please wait for admin approval.
          You will receive an email once your account has been reviewed.
        </p>
        <button
          onClick={() => navigate("/login")}
          className="text-primary font-semibold hover:underline text-sm"
        >
          Back to Login
        </button>
      </div>
    );
  }

  return (
    <div>
      <h1 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-2">
        Welcome
      </h1>
      <p className="text-muted-foreground text-sm mb-6">
        Let's help you get started
      </p>

      <form onSubmit={handleRegister} className="space-y-4">
        {/* 1. Full Name */}
        <InputField
          label="Full Name"
          placeholder="Juan Dela Cruz"
          value={fullName}
          onChange={(v) => {
            setFullName(v);
            clearError("fullName");
          }}
          icon={User}
          error={errors.fullName}
        />

        {/* 2. Birthdate / Age */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground/80 block pl-1">
              Birthdate <span className="text-destructive">*</span>
            </label>
            <div className="relative group">
              <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
              <input
                type="date"
                value={birthdate}
                onChange={(e) => {
                  setBirthdate(e.target.value);
                  clearError("birthdate");
                }}
                max={new Date().toISOString().split("T")[0]}
                className={`w-full h-12 rounded-xl bg-accent/50 border-0 pl-11 pr-4 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/30 focus:bg-accent/80 transition-all duration-200 ${errors.birthdate ? "ring-2 ring-destructive/40" : ""}`}
              />
            </div>
            {errors.birthdate && (
              <p className="text-xs text-destructive pl-1">
                {errors.birthdate}
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground/80 block pl-1">
              Age
            </label>
            <input
              type="text"
              value={age}
              readOnly
              placeholder="—"
              className="w-full h-12 rounded-xl bg-accent/30 border-0 px-4 text-sm text-foreground/70 outline-none cursor-not-allowed"
            />
          </div>
        </div>

        {/* 3. Address */}
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-foreground/80 block pl-1">
            Address <span className="text-destructive">*</span>
          </label>
          <div className="relative group">
            <MapPin className="absolute left-4 top-3.5 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
            <textarea
              placeholder="Your complete address"
              value={address}
              onChange={(e) => {
                setAddress(e.target.value);
                clearError("address");
              }}
              rows={2}
              className={`w-full rounded-xl bg-accent/50 border-0 pl-11 pr-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/60 outline-none focus:ring-2 focus:ring-primary/30 focus:bg-accent/80 transition-all duration-200 resize-none ${errors.address ? "ring-2 ring-destructive/40" : ""}`}
            />
          </div>
          {errors.address && (
            <p className="text-xs text-destructive pl-1">{errors.address}</p>
          )}
        </div>

        {/* 4. Email / Contact No. */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <InputField
            type="email"
            label="Email"
            placeholder="your@email.com"
            value={email}
            onChange={(v) => {
              setEmail(v);
              clearError("email");
            }}
            icon={Mail}
            error={errors.email}
          />
          <InputField
            label="Contact No."
            placeholder="+63 912 345 6789"
            value={contactNumber}
            onChange={(v) => {
              setContactNumber(v);
              clearError("contactNumber");
            }}
            icon={Phone}
            error={errors.contactNumber}
          />
        </div>

        {/* 5. Password */}
        <InputField
          type="password"
          label="Password"
          placeholder="••••••••"
          value={password}
          onChange={(v) => {
            setPassword(v);
            clearError("password");
          }}
          icon={Lock}
          error={errors.password}
        />

        {/* 6. Confirm Password */}
        <InputField
          type="password"
          label="Confirm Password"
          placeholder="••••••••"
          value={confirmPassword}
          onChange={(v) => {
            setConfirmPassword(v);
            clearError("confirmPassword");
          }}
          icon={Lock}
          error={errors.confirmPassword}
        />

        {/* 7. Upload 2 Valid IDs */}
        <FileUploadField
          files={idFiles}
          onChange={(f) => {
            setIdFiles(f);
            clearError("idFiles");
          }}
          error={errors.idFiles}
        />

        {/* Terms checkbox */}
        <div className="pt-1">
          <label className="flex items-start gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={agreeTerms}
              onChange={(e) => {
                setAgreeTerms(e.target.checked);
                clearError("agreeTerms");
              }}
              className="mt-0.5 h-4 w-4 rounded border-border text-primary focus:ring-2 focus:ring-primary/30 accent-primary"
            />
            <span className="text-xs text-muted-foreground leading-relaxed">
              I agree to the{" "}
              <button
                type="button"
                className="text-primary font-medium hover:underline"
              >
                Terms & Privacy Policy
              </button>
            </span>
          </label>
          {errors.agreeTerms && (
            <p className="text-xs text-destructive pl-1 mt-1">
              {errors.agreeTerms}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full h-12 rounded-xl bg-gradient-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.98] transition-all duration-200 disabled:opacity-60 disabled:pointer-events-none shadow-md mt-2"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <UserPlus className="h-4 w-4" />
          )}
          {loading ? "Submitting..." : "Sign Up"}
        </button>
      </form>

      {/* Social sign-up */}
      <div className="relative my-5">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center text-xs">
          <span className="px-3 bg-card text-muted-foreground">
            or sign up with
          </span>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          className="flex items-center justify-center gap-2 h-11 rounded-xl border border-border bg-card hover:bg-muted/50 transition-colors text-sm font-medium text-foreground"
          onClick={() => toast.info("Google sign-up coming soon")}
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          Google
        </button>
        <button
          type="button"
          className="flex items-center justify-center gap-2 h-11 rounded-xl border border-border bg-card hover:bg-muted/50 transition-colors text-sm font-medium text-foreground"
          onClick={() => toast.info("Facebook sign-up coming soon")}
        >
          <svg className="h-4 w-4" fill="#1877F2" viewBox="0 0 24 24">
            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
          </svg>
          Facebook
        </button>
      </div>

      <p className="text-center text-sm text-muted-foreground mt-6">
        Already have an account?{" "}
        <button
          onClick={onSwitchToLogin}
          className="text-primary font-semibold hover:underline"
        >
          Log in
        </button>
      </p>
    </div>
  );
};

export default RegisterForm;
