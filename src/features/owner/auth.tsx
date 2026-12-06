import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ShieldCheck, ArrowRight, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Brand, Field, IconButton } from "../workspace/shared";
import { ownerDemo } from "./models";
import { ownerService } from "./services";
export function OwnerLogin() {
  const navigate = useNavigate();
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [forgot, setForgot] = useState(false);
  const [sent, setSent] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setLoading(true);
    setError("");
    try {
      await ownerService.signIn(
        String(f.get("login")),
        String(f.get("password")),
        f.has("remember"),
      );
      void navigate({ to: "/admin/dashboard", replace: true });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to sign in.");
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className="admin-login">
      <header className="admin-login-header">
        <div className="flex items-center gap-3">
          <Brand />
          <span className="badge active">OWNER</span>
        </div>
        <Button variant="ghost" size="sm" asChild>
          <Link to="/">
            Main CRM <ArrowRight />
          </Link>
        </Button>
      </header>
      <section className="admin-login-content">
        <div className="admin-login-heading-icon">
          <ShieldCheck />
        </div>
        <h1>Owner Admin Login</h1>
        <p>Next Work Platform · Platform ownership</p>
        <form onSubmit={submit}>
          <Field label="Email / Login ID">
            <input
              className="field-input"
              name="login"
              autoComplete="username"
              required
              placeholder="Owner email or login ID"
            />
          </Field>
          <Field label="Password">
            <div className="password-field">
              <input
                className="field-input"
                name="password"
                type={show ? "text" : "password"}
                autoComplete="current-password"
                required
                placeholder="Enter owner password"
              />
              <IconButton
                label={show ? "Hide password" : "Show password"}
                onClick={() => setShow(!show)}
              >
                {show ? <EyeOff /> : <Eye />}
              </IconButton>
            </div>
          </Field>
          <div className="login-options">
            <label>
              <input type="checkbox" name="remember" />
              Remember Me
            </label>
            <Button
              variant="link"
              type="button"
              className="!p-0 !h-auto !text-[11px]"
              onClick={() => setForgot(true)}
            >
              Forgot Password?
            </Button>
          </div>
          {error && (
            <p className="error-text mb-4" role="alert">
              {error}
            </p>
          )}
          <Button className="sign-in" type="submit" disabled={loading}>
            {loading ? <LoaderCircle className="animate-spin" /> : <ShieldCheck />}
            {loading ? "Signing in…" : "Secure Login"}
            {!loading && <ArrowRight />}
          </Button>
        </form>
        <div className="admin-login-note">
          <strong>Demo only — no real authentication.</strong>
          <p className="mt-2">
            Sample owner: <code>{ownerDemo.email}</code>
            <br />
            Sample password: <code>{ownerDemo.password}</code>
          </p>
          <p className="mt-2">
            Use these public samples, not real credentials. Owner provisioning and secure access
            require a connected service.
          </p>
        </div>
      </section>
      <footer className="admin-login-footer">
        <span>NWP — Your Complete Workspace</span>
        <span>One owner · Independent CRM accounts</span>
      </footer>
      {forgot && (
        <Dialog open onOpenChange={setForgot}>
          <DialogContent className="modal-content">
            <DialogTitle>Owner account recovery</DialogTitle>
            <DialogDescription>
              No email is sent in this demo. Your owner sample password remains unchanged.
            </DialogDescription>
            {sent ? (
              <p className="text-sm text-muted-foreground">
                Recovery preview recorded. Return to sign in using the sample owner credentials.
              </p>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSent(true);
                }}
              >
                <Field label="Owner email">
                  <input
                    className="field-input"
                    type="email"
                    required
                    placeholder="owner@example.com"
                  />
                </Field>
                <div className="form-actions">
                  <Button type="submit">Preview recovery request</Button>
                </div>
              </form>
            )}
            <Button
              variant="outline"
              onClick={() => {
                setForgot(false);
                setSent(false);
              }}
            >
              Back to owner login
            </Button>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
export function DemoRecovery({ token }: { token: string }) {
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const password = String(f.get("password"));
    if (password !== f.get("confirm")) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await ownerService.recover(token, password);
      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to reset password.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="admin-login">
      <header className="admin-login-header">
        <Brand />
      </header>
      <section className="admin-login-content">
        <h1>{done ? "Password updated" : "Set your demo password"}</h1>
        <p>
          Browser-only recovery preview. No email service or production security is connected. Use a
          made-up password.
        </p>
        {done ? (
          <Button className="sign-in" asChild>
            <Link to="/">
              Back to CRM login <ArrowRight />
            </Link>
          </Button>
        ) : token ? (
          <form onSubmit={submit}>
            <Field label="New password">
              <div className="password-field">
                <input
                  className="field-input"
                  name="password"
                  type={show ? "text" : "password"}
                  minLength={8}
                  required
                  autoComplete="new-password"
                />
                <IconButton
                  label={show ? "Hide password" : "Show password"}
                  onClick={() => setShow(!show)}
                >
                  {show ? <EyeOff /> : <Eye />}
                </IconButton>
              </div>
            </Field>
            <Field label="Confirm password">
              <input
                className="field-input"
                name="confirm"
                type="password"
                minLength={8}
                required
                autoComplete="new-password"
              />
            </Field>
            {error && (
              <p role="alert" className="error-text mb-4">
                {error}
              </p>
            )}
            <Button className="sign-in" disabled={busy} type="submit">
              {busy && <LoaderCircle className="animate-spin" />}Save demo password
            </Button>
          </form>
        ) : (
          <p role="alert" className="error-text">
            This link has no recovery token. Ask the owner for a new demo invitation.
          </p>
        )}
      </section>
    </div>
  );
}
