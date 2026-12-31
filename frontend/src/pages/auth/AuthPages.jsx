import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  UserRound,
  Hash,
  ChevronDown,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { AuthLayout } from "../../layouts/AuthLayout";
import {
  DemoCredentials,
  DemoNotice,
} from "../../components/common/EmptyState";

const loginSchema = z.object({
  accountType: z.enum(["student", "staff"]),
  identifier: z
    .string()
    .min(3, "Enter your enrollment number or institutional email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});
const registerSchema = z
  .object({
    name: z.string().min(2, "Enter your full name"),
    enrollmentNumber: z
      .string()
      .regex(/^RU\d{10,12}$/i, "Use the RUxxxxx enrollment format"),
    department: z.string().min(2, "Select your department"),
    course: z.string().min(2, "Enter your course"),
    semester: z.coerce.number().min(1, "Choose a semester").max(20),
    password: z.string().min(8, "Use at least 8 characters"),
    confirmPassword: z.string().min(8, "Confirm your password"),
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

function Field({ label, error, icon: Icon, children, hint }) {
  return (
    <label className="form-field">
      <span className="form-field__label">{label}</span>
      <div className={`input-wrap ${error ? "input-wrap--error" : ""}`}>
        {Icon && <Icon size={17} />}
        {children}
      </div>
      {error && <small className="field-error">{error}</small>}
      {hint && !error && <small className="field-hint">{hint}</small>}
    </label>
  );
}

export function LoginPage() {
  const { user, login, isDemoMode } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState("");
  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { accountType: "student" },
  });
  const accountType = useWatch({ control, name: "accountType" });
  if (user)
    return (
      <Navigate
        to={user.role === "ADMIN" ? "/admin/dashboard" : "/dashboard"}
        replace
      />
    );
  const submit = async (values) => {
    setServerError("");
    try {
      await login({
        accountType: values.accountType,
        ...(values.accountType === "student"
          ? { enrollmentNumber: values.identifier, password: values.password }
          : { email: values.identifier, password: values.password }),
      });
      navigate("/dashboard");
    } catch (error) {
      setServerError(
        error?.response?.data?.message ||
          error.message ||
          "We could not sign you in. Please check your details.",
      );
    }
  };
  const applyDemo = (values) => {
    setValue("accountType", values.accountType);
    setValue("identifier", values.identifier);
    setValue("password", values.password);
    setServerError("");
  };
  return (
    <AuthLayout>
      <div className="auth-form">
        <div className="auth-form__intro">
          <span className="form-overline">Welcome back</span>
          <h2>
            Sign in to your
            <br />
            <em>recovery space.</em>
          </h2>
          <p>Keep track of reports, matches and claims in one place.</p>
        </div>
        <div className="account-switcher" role="tablist">
          <button
            type="button"
            className={accountType === "student" ? "active" : ""}
            onClick={() => {
              setValue("accountType", "student");
              setValue("identifier", "");
            }}
            role="tab"
          >
            Student
          </button>
          <button
            type="button"
            className={accountType === "staff" ? "active" : ""}
            onClick={() => {
              setValue("accountType", "staff");
              setValue("identifier", "");
            }}
            role="tab"
          >
            Faculty / Staff
          </button>
        </div>
        <form onSubmit={handleSubmit(submit)} className="stack-form">
          <Field
            label={
              accountType === "student"
                ? "Enrollment number"
                : "Institutional email"
            }
            error={errors.identifier?.message}
            icon={accountType === "student" ? Hash : Mail}
          >
            <input
              {...register("identifier")}
              type={accountType === "student" ? "text" : "email"}
              placeholder={
                accountType === "student"
                  ? "RU2024012345"
                  : "name@renaissance.ac.in"
              }
              autoComplete="username"
            />
          </Field>
          <Field
            label="Password"
            error={errors.password?.message}
            icon={LockKeyhole}
          >
            <input
              {...register("password")}
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              autoComplete="current-password"
            />
            <button
              type="button"
              className="input-action"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </Field>
          {serverError && (
            <div className="form-alert form-alert--error">{serverError}</div>
          )}
          <div className="form-row form-row--between">
            <label className="check-label">
              <input type="checkbox" /> <span>Keep me signed in</span>
            </label>
            <button type="button" className="quiet-link">
              Forgot password?
            </button>
          </div>
          <button
            className="btn btn--primary btn--full"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Signing you in…" : "Continue to CampusRecover"}{" "}
            {!isSubmitting && <ArrowRight size={17} />}
          </button>
        </form>
        <p className="auth-switch">
          New to CampusRecover?{" "}
          <Link to="/register">
            Create a student account <ArrowRight size={14} />
          </Link>
        </p>
        <DemoCredentials onSelect={applyDemo} />
        {isDemoMode && <DemoNotice />}
      </div>
    </AuthLayout>
  );
}

export function RegisterPage() {
  const { user, register: registerUser, isDemoMode } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { semester: 1 },
  });
  if (user) return <Navigate to="/dashboard" replace />;
  const submit = async (values) => {
    setServerError("");
    try {
      const payload = { ...values };
      delete payload.confirmPassword;
      await registerUser(payload);
      navigate("/dashboard");
    } catch (error) {
      setServerError(
        error?.response?.data?.message ||
          error.message ||
          "We could not create your account.",
      );
    }
  };
  return (
    <AuthLayout>
      <div className="auth-form auth-form--register">
        <div className="auth-form__intro">
          <span className="form-overline">Student registration</span>
          <h2>
            Make campus
            <br />
            <em>a little more connected.</em>
          </h2>
          <p>
            Create your RU account to report items and follow recovery updates.
          </p>
        </div>
        <form onSubmit={handleSubmit(submit)} className="stack-form">
          <div className="form-grid form-grid--two">
            <Field
              label="Full name"
              error={errors.name?.message}
              icon={UserRound}
            >
              <input
                {...register("name")}
                placeholder="Your full name"
                autoComplete="name"
              />
            </Field>
            <Field
              label="Enrollment number"
              error={errors.enrollmentNumber?.message}
              icon={Hash}
            >
              <input
                {...register("enrollmentNumber")}
                placeholder="RU2024012345"
              />
            </Field>
          </div>
          <div className="form-grid form-grid--two">
            <Field label="Department" error={errors.department?.message}>
              <div className="select-wrap">
                <select {...register("department")} defaultValue="">
                  <option value="" disabled>
                    Select department
                  </option>
                  <option>School of Technology</option>
                  <option>School of Management</option>
                  <option>School of Law</option>
                  <option>School of Commerce</option>
                  <option>School of Design</option>
                </select>
                <ChevronDown size={16} />
              </div>
            </Field>
            <Field label="Course" error={errors.course?.message}>
              <input
                {...register("course")}
                placeholder="e.g. B.Tech Computer Science"
              />
            </Field>
          </div>
          <Field label="Semester" error={errors.semester?.message}>
            <div className="select-wrap">
              <select {...register("semester")}>
                <option value="1">Semester 1</option>
                <option value="2">Semester 2</option>
                <option value="3">Semester 3</option>
                <option value="4">Semester 4</option>
                <option value="5">Semester 5</option>
                <option value="6">Semester 6</option>
                <option value="7">Semester 7</option>
                <option value="8">Semester 8</option>
              </select>
              <ChevronDown size={16} />
            </div>
          </Field>
          <div className="form-grid form-grid--two">
            <Field
              label="Password"
              error={errors.password?.message}
              icon={LockKeyhole}
            >
              <input
                {...register("password")}
                type="password"
                placeholder="At least 8 characters"
              />
            </Field>
            <Field
              label="Confirm password"
              error={errors.confirmPassword?.message}
              icon={LockKeyhole}
            >
              <input
                {...register("confirmPassword")}
                type="password"
                placeholder="Repeat your password"
              />
            </Field>
          </div>
          {serverError && (
            <div className="form-alert form-alert--error">{serverError}</div>
          )}
          <button
            className="btn btn--primary btn--full"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Creating your account…" : "Create student account"}{" "}
            {!isSubmitting && <ArrowRight size={17} />}
          </button>
        </form>
        <p className="auth-switch">
          Already have an account?{" "}
          <Link to="/login">
            Sign in <ArrowRight size={14} />
          </Link>
        </p>
        {isDemoMode && <DemoNotice />}
      </div>
    </AuthLayout>
  );
}
