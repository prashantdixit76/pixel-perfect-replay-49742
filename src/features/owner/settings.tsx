import { useState } from "react";
import { ShieldCheck, Check, Sun, Moon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { PageHeading, Field } from "../workspace/shared";
import { useOwner } from "./store";
import { ownerService } from "./services";
import { ownerDemo } from "./models";
export function OwnerProfile() {
  const { data } = useOwner();
  const [name, setName] = useState(data.profile.name);
  const [email, setEmail] = useState(data.profile.contactEmail);
  return (
    <>
      <PageHeading
        title="Admin Profile"
        description="The single platform owner’s independent profile."
      />
      <section className="settings-section owner-settings">
        <div className="flex items-center gap-4 mb-7">
          <div className="avatar !w-16 !h-16 !text-xl">
            {data.profile.name
              .split(" ")
              .slice(0, 2)
              .map((n) => n[0])
              .join("")}
          </div>
          <div>
            <h2>{data.profile.name}</h2>
            <p>Platform owner · Demo account</p>
          </div>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            ownerService.save({
              ...ownerService.load(),
              profile: { ...data.profile, name: name.trim(), contactEmail: email },
            });
            toast.success("Owner profile saved separately from CRM profiles");
          }}
        >
          <Field label="Full Name">
            <input
              className="field-input"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          <Field label="Contact Email">
            <input
              className="field-input"
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
          <Field label="Owner Login ID">
            <input className="field-input" readOnly value={ownerDemo.email} />
          </Field>
          <div className="form-actions">
            <Button type="submit">
              <Check />
              Save profile
            </Button>
          </div>
        </form>
        <div className="owner-access-note mt-6">
          <ShieldCheck />
          <div>
            <strong>One owner account</strong>
            <p>Changing contact details does not change demo sign-in credentials.</p>
          </div>
        </div>
      </section>
    </>
  );
}
export function OwnerSettings() {
  const { data } = useOwner();
  const update = (changes: Partial<typeof data.settings>) => {
    ownerService.save({ ...ownerService.load(), settings: { ...data.settings, ...changes } });
    toast.success("Owner preferences saved");
  };
  return (
    <>
      <PageHeading
        title="Admin Settings"
        description="Owner preferences and platform access policy."
      />
      <section className="settings-section owner-settings">
        <h2>Appearance</h2>
        <div className="settings-row">
          <div>
            <h3>Owner panel theme</h3>
            <p>Independent from regular-user workspace preferences.</p>
          </div>
          <div className="view-toggle !ml-0">
            {(["light", "dark"] as const).map((theme) => (
              <Button
                variant="ghost"
                className={data.profile.theme === theme ? "selected" : ""}
                key={theme}
                onClick={() =>
                  ownerService.save({ ...ownerService.load(), profile: { ...data.profile, theme } })
                }
              >
                {theme === "light" ? <Sun /> : <Moon />}
                {theme === "light" ? "Light" : "Dark"}
              </Button>
            ))}
          </div>
        </div>
        <h2 className="mt-6">Owner preferences</h2>
        <div className="settings-row">
          <div>
            <h3>Registration request badge</h3>
            <p>Pending requests in the owner navigation.</p>
          </div>
          <Switch
            aria-label="Registration request badge"
            checked={data.settings.requestNotifications}
            onCheckedChange={(v) => update({ requestNotifications: v })}
          />
        </div>
        <div className="settings-row">
          <div>
            <h3>Account activity on dashboard</h3>
            <p>Include account-control events in recent activity.</p>
          </div>
          <Switch
            aria-label="Account activity on dashboard"
            checked={data.settings.accountNotifications}
            onCheckedChange={(v) => update({ accountNotifications: v })}
          />
        </div>
        <h2 className="mt-6">Access policy</h2>
        <div className="settings-row">
          <div>
            <h3>Registration requires owner approval</h3>
            <p>Automatic public account creation is disabled.</p>
          </div>
          <span className="badge active">Required</span>
        </div>
        <div className="settings-row">
          <div>
            <h3>Authorized platform owners</h3>
            <p>Regular accounts cannot grant owner access.</p>
          </div>
          <strong>1</strong>
        </div>
        <div className="owner-access-note mt-6">
          <ShieldCheck />
          <div>
            <strong>Demo service status</strong>
            <p>
              No authentication service, database, encrypted vault or email delivery is connected.
              Real authorization and private data isolation must be enforced by the future connected
              service.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
