import { useState } from "react";
import { Eye, EyeOff, LucideIcon } from "lucide-react";

interface InputFieldProps {
  type?: string;
  placeholder?: string;
  value: string;
  onChange: (val: string) => void;
  icon?: LucideIcon;
  label?: string;
  error?: string;
}

const InputField = ({
  type = "text",
  placeholder,
  value,
  onChange,
  icon: Icon,
  label,
  error,
}: InputFieldProps) => {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";
  const inputType = isPassword ? (showPassword ? "text" : "password") : type;

  return (
    <div className="space-y-1.5">
      {label && (
        <label className="text-sm font-medium text-foreground/80 block pl-1">
          {label}
        </label>
      )}
      <div className="relative group">
        {Icon && (
          <Icon className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
        )}
        <input
          type={inputType}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`
            w-full h-12 rounded-xl bg-accent/50 border-0
            ${Icon ? "pl-11" : "pl-4"} ${isPassword ? "pr-11" : "pr-4"}
            text-sm text-foreground placeholder:text-muted-foreground/60
            outline-none
            focus:ring-2 focus:ring-primary/30 focus:bg-accent/80
            transition-all duration-200
            ${error ? "ring-2 ring-destructive/40" : ""}
          `}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        )}
      </div>
      {error && (
        <p className="text-xs text-destructive pl-1">{error}</p>
      )}
    </div>
  );
};

export default InputField;
