import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import {
  Plus,
  Search,
  Eye,
  Pencil,
  UserCheck,
  UserX,
  Pause,
  KeyRound,
  Trash2,
  Check,
  X,
  Mail,
  ArrowUpRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import { PageHeading, Field, IconButton, Confirm, Badge } from "../workspace/shared";
import { useOwner } from "./store";
import { ownerService } from "./services";
import { type PlatformUser, type JoinRequest, type AccountStatus } from "./models";
export function displayTime(date: string | null) {
  return date
    ? new Date(date).toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Never";
}
function failure(error: unknown) {
  toast.error(error instanceof Error ? error.message : "The action could not be completed.");
}
export function InvitationPreview({ token, onClose }: { token: string; onClose: () => void }) {
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="modal-content">
        <DialogTitle>Demo password invitation</DialogTitle>
        <DialogDescription>
          No email was sent. This one-use browser demo link expires in 24 hours and only works on
          this device. Do not share real credentials.
        </DialogDescription>
        <Button asChild>
          <Link to="/reset-password" search={{ token }}>
            <Mail />
            Open password setup preview <ArrowUpRight />
          </Link>
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            void navigator.clipboard
              .writeText(
                `${window.location.origin}/reset-password?token=${encodeURIComponent(token)}`,
              )
              .then(
                () => toast.success("Demo link copied"),
                () => toast.error("Could not copy the link"),
              );
          }}
        >
          Copy demo invitation link
        </Button>
      </DialogContent>
    </Dialog>
  );
}
export function UserEditor({
  user,
  request,
  onClose,
  onInvitation,
}: {
  user: PlatformUser | null;
  request?: JoinRequest;
  onClose: () => void;
  onInvitation: (token: string) => void;
}) {
  const [invitation, setInvitation] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    const details = {
      name: String(f.get("name")),
      email: String(f.get("email")),
      loginId: String(f.get("loginId")),
    };
    try {
      if (user) ownerService.editUser(user.id, details);
      else {
        const result = await ownerService.createUser(
          {
            ...details,
            status: String(f.get("status") || "Active") as AccountStatus,
            password: String(f.get("password") || ""),
            invitation: request ? true : invitation,
          },
          request?.id,
        );
        if (result.link) onInvitation(result.link);
      }
      toast.success(
        user
          ? "User details saved"
          : request
            ? "Request approved; demo invitation prepared"
            : "Demo account created",
      );
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save account.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="modal-content">
        <DialogTitle>
          {user
            ? "Edit User Details"
            : request
              ? "Approve Registration Request"
              : "Create New User"}
        </DialogTitle>
        <DialogDescription>
          {request
            ? "Approval prepares a demo password invitation. No email is sent."
            : "Regular CRM account · Demo data on this device only."}
        </DialogDescription>
        <form onSubmit={submit}>
          <div className="form-grid">
            <Field label="Full Name" full>
              <input
                className="field-input"
                name="name"
                required
                defaultValue={user?.name ?? request?.name ?? ""}
              />
            </Field>
            <Field label="Email Address" full>
              <input
                className="field-input"
                name="email"
                type="email"
                required
                readOnly={!!request}
                defaultValue={user?.email ?? request?.email ?? ""}
              />
            </Field>
            <Field label="Login ID (optional)" full>
              <input
                className="field-input"
                name="loginId"
                defaultValue={user?.loginId ?? ""}
                placeholder="Defaults to email"
                pattern="[a-zA-Z0-9@._+\-]+"
              />
            </Field>
            {!user && !request && (
              <>
                <Field label="Account Status" full>
                  <select className="field-input" name="status" disabled={invitation}>
                    <option>Active</option>
                    <option>Inactive</option>
                    <option>Suspended</option>
                  </select>
                </Field>
                <Field label="Password Setup" full>
                  <select
                    className="field-input"
                    aria-label="Password setup option"
                    value={invitation ? "invitation" : "password"}
                    onChange={(e) => setInvitation(e.target.value === "invitation")}
                  >
                    <option value="invitation">Prepare demo invitation</option>
                    <option value="password">Set made-up demo password</option>
                  </select>
                </Field>
                {!invitation && (
                  <Field label="Made-up password (8+ characters)" full>
                    <input
                      className="field-input"
                      name="password"
                      type="password"
                      minLength={8}
                      required
                      autoComplete="new-password"
                    />
                  </Field>
                )}
              </>
            )}
          </div>
          {error && (
            <p className="error-text mt-3" role="alert">
              {error}
            </p>
          )}
          <div className="form-actions">
            <Button variant="outline" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              <Check />
              {busy
                ? "Saving…"
                : user
                  ? "Save details"
                  : request
                    ? "Approve & prepare invitation"
                    : "Create account"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
export function UsersView({ accounts = false }: { accounts?: boolean }) {
  const { data } = useOwner();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All");
  const [editor, setEditor] = useState<{ user: PlatformUser | null } | null>(null);
  const [detail, setDetail] = useState<PlatformUser | null>(null);
  const [deletion, setDeletion] = useState<PlatformUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const users = data.users.filter(
    (u) =>
      (status === "All" || u.status === status) &&
      `${u.name} ${u.email} ${u.loginId} ${u.id}`.toLowerCase().includes(query.toLowerCase()),
  );
  const changeStatus = (user: PlatformUser, next: AccountStatus) => {
    try {
      ownerService.setStatus(user.id, next);
      toast.success(`Account ${next.toLowerCase()}`);
    } catch (e) {
      failure(e);
    }
  };
  return (
    <>
      <PageHeading
        title={accounts ? "Account Management" : "User Management"}
        description={
          accounts
            ? "Account access, recovery and sign-in history."
            : "All registered regular-user accounts."
        }
      >
        <Button onClick={() => setEditor({ user: null })}>
          <Plus />
          Create New User
        </Button>
      </PageHeading>
      <div className="owner-toolbar">
        <div className="owner-search">
          <Search />
          <input
            className="field-input"
            aria-label="Search users"
            placeholder="Search name, email or user ID…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <select
          className="field-input"
          aria-label="Filter account status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          {["All", "Active", "Inactive", "Suspended", "Invited"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <span>{users.length} accounts</span>
      </div>
      <div className="admin-table-wrap">
        <table className="admin-table owner-users-table">
          <thead>
            <tr>
              <th>User Name / Unique ID</th>
              <th>Email Address / Login ID</th>
              <th>Account Status</th>
              <th>Registration Date</th>
              <th>Last Login</th>
              {accounts && <th>Password Reset</th>}
              <th>Available Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>
                  <div className="admin-project-name">
                    <div className="avatar">
                      {u.name
                        .split(" ")
                        .slice(0, 2)
                        .map((n) => n[0])
                        .join("")}
                    </div>
                    <div>
                      <strong>{u.name}</strong>
                      <small className="owner-user-id" title={u.id}>
                        {u.id}
                      </small>
                    </div>
                  </div>
                </td>
                <td>
                  {u.email}
                  <small>{u.loginId}</small>
                </td>
                <td>
                  <Badge value={u.status} />
                </td>
                <td>{displayTime(u.registered)}</td>
                <td>{displayTime(u.lastLogin)}</td>
                {accounts && (
                  <td>
                    <Badge value={u.resetStatus} />
                  </td>
                )}
                <td>
                  <div className="admin-actions">
                    <IconButton label={`View ${u.name}`} onClick={() => setDetail(u)}>
                      <Eye />
                    </IconButton>
                    <IconButton label={`Edit ${u.name}`} onClick={() => setEditor({ user: u })}>
                      <Pencil />
                    </IconButton>
                    <IconButton
                      label={u.status === "Active" ? `Deactivate ${u.name}` : `Activate ${u.name}`}
                      onClick={() => changeStatus(u, u.status === "Active" ? "Inactive" : "Active")}
                    >
                      {u.status === "Active" ? <UserX /> : <UserCheck />}
                    </IconButton>
                    <IconButton
                      label={`Suspend ${u.name}`}
                      onClick={() => changeStatus(u, "Suspended")}
                    >
                      <Pause />
                    </IconButton>
                    <IconButton
                      label={`Reset password for ${u.name}`}
                      onClick={() => {
                        void ownerService.requestReset(u.id).then(setToken).catch(failure);
                      }}
                    >
                      <KeyRound />
                    </IconButton>
                    <IconButton label={`Delete ${u.name}`} onClick={() => setDeletion(u)}>
                      <Trash2 />
                    </IconButton>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!users.length && <div className="empty-state">No accounts match your filters.</div>}
        <div className="admin-table-footer">
          <span>
            {users.length} of {data.users.length} registered users
          </span>
          <span>Owner account is separate</span>
        </div>
      </div>
      {editor && (
        <UserEditor user={editor.user} onClose={() => setEditor(null)} onInvitation={setToken} />
      )}
      {detail && (
        <Dialog open onOpenChange={() => setDetail(null)}>
          <DialogContent className="modal-content">
            <DialogTitle>User Account Information</DialogTitle>
            <DialogDescription>
              Regular CRM account information. Existing passwords are never displayed.
            </DialogDescription>
            <dl className="admin-detail">
              {Object.entries({
                "Full name": detail.name,
                Email: detail.email,
                "User ID": detail.id,
                "Login ID": detail.loginId,
                Status: detail.status,
                Registered: displayTime(detail.registered),
                "Last login": displayTime(detail.lastLogin),
                "Password reset": detail.resetStatus,
              }).map(([key, value]) => (
                <div className="min-w-0" key={key}>
                  <dt>{key}</dt>
                  <dd className="break-all">{value}</dd>
                </div>
              ))}
            </dl>
          </DialogContent>
        </Dialog>
      )}
      {deletion && (
        <Confirm
          title={`Delete ${deletion.name}?`}
          description="This removes the demo account and revokes CRM access. Existing project storage is preserved; this action cannot restore account access."
          onClose={() => setDeletion(null)}
          onConfirm={() => {
            ownerService.deleteUser(deletion.id);
            toast.success("Account deleted");
          }}
        />
      )}
      {token && <InvitationPreview token={token} onClose={() => setToken(null)} />}
    </>
  );
}
export function RequestsView() {
  const { data } = useOwner();
  const [filter, setFilter] = useState("All");
  const [request, setRequest] = useState<JoinRequest | null>(null);
  const [detail, setDetail] = useState<JoinRequest | null>(null);
  const [reject, setReject] = useState<JoinRequest | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const requests = data.requests.filter((r) => filter === "All" || r.status === filter);
  return (
    <>
      <PageHeading
        title="Registration Requests"
        description="Only owner-approved applicants receive a CRM account."
      />
      <div className="owner-toolbar">
        <select
          className="field-input"
          aria-label="Filter request status"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          {["All", "Pending", "Approved", "Rejected"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <span>{requests.length} requests</span>
      </div>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Applicant Name</th>
              <th>Email Address</th>
              <th>Request Date</th>
              <th>Request Status</th>
              <th>Available Actions</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((r) => (
              <tr key={r.id}>
                <td>
                  <strong>{r.name}</strong>
                </td>
                <td>{r.email}</td>
                <td>{displayTime(r.date)}</td>
                <td>
                  <Badge value={r.status} />
                </td>
                <td>
                  <div className="admin-actions">
                    <IconButton label={`View request from ${r.name}`} onClick={() => setDetail(r)}>
                      <Eye />
                    </IconButton>
                    {r.status === "Pending" && (
                      <>
                        <IconButton label={`Approve ${r.name}`} onClick={() => setRequest(r)}>
                          <Check />
                        </IconButton>
                        <IconButton label={`Reject ${r.name}`} onClick={() => setReject(r)}>
                          <X />
                        </IconButton>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!requests.length && <div className="empty-state">No requests with this status.</div>}
      </div>
      {request && (
        <UserEditor
          user={null}
          request={request}
          onClose={() => setRequest(null)}
          onInvitation={setToken}
        />
      )}
      {detail && (
        <Dialog open onOpenChange={() => setDetail(null)}>
          <DialogContent className="modal-content">
            <DialogTitle>{detail.name}</DialogTitle>
            <DialogDescription>
              {detail.email} · {displayTime(detail.date)}
            </DialogDescription>
            <Badge value={detail.status} />
            <p className="text-sm leading-6">
              {detail.notes || "No additional information provided."}
            </p>
          </DialogContent>
        </Dialog>
      )}
      {reject && (
        <Dialog open onOpenChange={() => setReject(null)}>
          <DialogContent className="modal-content">
            <DialogTitle>Reject {reject.name}?</DialogTitle>
            <DialogDescription>No account will be created for this request.</DialogDescription>
            <div className="form-actions">
              <Button variant="outline" onClick={() => setReject(null)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() => {
                  try {
                    ownerService.rejectRequest(reject.id);
                    setReject(null);
                    toast.success("Request rejected");
                  } catch (e) {
                    failure(e);
                  }
                }}
              >
                <X />
                Reject request
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
      {token && <InvitationPreview token={token} onClose={() => setToken(null)} />}
    </>
  );
}
