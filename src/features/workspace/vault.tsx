import { useRef, useState, type FormEvent } from "react";
import {
  LockKeyhole,
  FileText,
  Link2,
  StickyNote,
  Plus,
  Eye,
  EyeOff,
  Copy,
  ExternalLink,
  Trash2,
  Pencil,
  Upload,
  ShieldAlert,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import { useWorkspace } from "./store";
import { dateOffset, type VaultItem } from "./models";
import { PageHeading, Field, IconButton, Empty, Confirm } from "./shared";
const types = [
  { key: "credential", label: "Credentials", icon: LockKeyhole },
  { key: "document", label: "Documents", icon: FileText },
  { key: "link", label: "Important links", icon: Link2 },
  { key: "instruction", label: "Instructions", icon: StickyNote },
] as const;
export function VaultView({
  projectId = null,
  embedded = false,
}: {
  projectId?: string | null;
  embedded?: boolean;
}) {
  const { data, saveVault, deleteVault } = useWorkspace();
  const [project, setProject] = useState(projectId ?? "All projects");
  const [tab, setTab] = useState<VaultItem["type"]>("credential");
  const [search, setSearch] = useState("");
  const [editor, setEditor] = useState<VaultItem | "new" | null>(null);
  const [remove, setRemove] = useState<VaultItem | null>(null);
  const [shown, setShown] = useState<string[]>([]);
  const [document, setDocument] = useState<VaultItem | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const list = data.vault.filter(
    (v) =>
      (!projectId || v.projectId === projectId) &&
      (project === "All projects" || v.projectId === project) &&
      v.type === tab &&
      `${v.name} ${v.notes}`.toLowerCase().includes(search.toLowerCase()),
  );
  const destination = projectId ?? (project === "All projects" ? data.projects[0]?.id : project);
  function upload(files: FileList | null) {
    if (!files || !destination) return;
    Array.from(files).forEach((file) =>
      saveVault({
        id: crypto.randomUUID(),
        projectId: destination,
        type: "document",
        name: file.name,
        size: `${(file.size / 1024).toFixed(1)} KB`,
        uploaded: dateOffset(0),
        fileCategory: "Project documents",
        notes:
          "Simulated upload. Only the file name and size are saved; file content is not stored.",
        url: "",
        username: "",
      }),
    );
  }
  const title = types.find((t) => t.key === tab)?.label ?? "Vault";
  return (
    <>
      {!embedded && (
        <PageHeading
          title="Project Vault"
          description="Everything important, organized by project."
        >
          <Button
            className="subtle-button"
            onClick={() => setEditor("new")}
            disabled={!data.projects.length}
          >
            <Plus />
            Add item
          </Button>
        </PageHeading>
      )}
      <div className="vault-disclaimer">
        <ShieldAlert />
        <div>
          <strong>Demo vault — dummy data only.</strong> Password masking is not security. Do not
          enter real credentials. Uploads are simulated; encrypted storage and access control are
          not connected.
        </div>
      </div>
      <div className="tabs">
        {types.map((t) => (
          <Button
            variant="ghost"
            className={`tab ${tab === t.key ? "selected" : ""}`}
            key={t.key}
            onClick={() => setTab(t.key)}
          >
            <t.icon />
            {t.label}
          </Button>
        ))}
      </div>
      <div className="filters">
        <input
          className="field-input search-field"
          placeholder={`Search ${title.toLowerCase()}...`}
          aria-label="Search vault"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {!projectId && (
          <select
            className="field-input"
            aria-label="Vault project"
            value={project}
            onChange={(e) => setProject(e.target.value)}
          >
            <option>All projects</option>
            {data.projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        )}
        <div className="ml-auto flex gap-2">
          {tab === "document" && (
            <Button
              variant="outline"
              disabled={!destination}
              onClick={() => fileRef.current?.click()}
            >
              <Upload />
              Upload files
            </Button>
          )}
          {embedded && (
            <Button onClick={() => setEditor("new")}>
              <Plus />
              Add item
            </Button>
          )}
        </div>
        <input
          type="file"
          className="hidden"
          ref={fileRef}
          multiple
          onChange={(e) => {
            upload(e.target.files);
            e.target.value = "";
          }}
          aria-label="Upload documents"
        />
      </div>
      {list.length ? (
        <div className="vault-grid">
          {list.map((v) => {
            const Icon = types.find((t) => t.key === v.type)?.icon ?? FileText;
            return (
              <article className="vault-item" key={v.id}>
                <div className="vault-item-heading">
                  <Icon />
                  <h3>{v.name}</h3>
                  <IconButton
                    label={`Edit ${v.name}`}
                    className="ml-auto"
                    onClick={() => setEditor(v)}
                  >
                    <Pencil />
                  </IconButton>
                </div>
                {v.type === "credential" ? (
                  <>
                    <p>{v.username}</p>
                    <div className="vault-secret">
                      <span>{shown.includes(v.id) ? "DEMO-PASSWORD" : "••••••••••••"}</span>
                      <div className="flex">
                        <IconButton
                          label={shown.includes(v.id) ? "Hide demo password" : "Show demo password"}
                          onClick={() =>
                            setShown((s) =>
                              s.includes(v.id) ? s.filter((id) => id !== v.id) : [...s, v.id],
                            )
                          }
                        >
                          {shown.includes(v.id) ? <EyeOff /> : <Eye />}
                        </IconButton>
                        <IconButton
                          label="Copy dummy password"
                          onClick={() => {
                            void navigator.clipboard
                              .writeText("DEMO-PASSWORD")
                              .then(() => toast.success("Dummy password copied"))
                              .catch(() => toast.error("Clipboard is not available."));
                          }}
                        >
                          <Copy />
                        </IconButton>
                      </div>
                    </div>
                  </>
                ) : v.type === "document" ? (
                  <p>{v.size} · Simulated document</p>
                ) : null}
                <p>{v.notes}</p>
                {v.url && (
                  <a href={v.url} target="_blank" rel="noreferrer" className="text-link mt-3">
                    Open link
                    <ExternalLink />
                  </a>
                )}
                {v.type === "document" && (
                  <Button variant="link" className="!px-0 !text-xs" onClick={() => setDocument(v)}>
                    File details
                    <ExternalLink />
                  </Button>
                )}
                <div className="vault-item-actions">
                  <span>{data.projects.find((p) => p.id === v.projectId)?.name}</span>
                  <IconButton label={`Remove ${v.name}`} onClick={() => setRemove(v)}>
                    <Trash2 />
                  </IconButton>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <Empty
          title={`No ${title.toLowerCase()} yet`}
          description="Keep the important details together with your project."
        />
      )}
      {editor && (
        <VaultEditor
          item={editor === "new" ? null : editor}
          type={tab}
          projectId={destination ?? null}
          onClose={() => setEditor(null)}
        />
      )}
      {remove && (
        <Confirm
          title={`Remove ${remove.name}?`}
          description="This demo vault item will be removed from this device."
          onConfirm={() => deleteVault(remove.id)}
          onClose={() => setRemove(null)}
        />
      )}
      {document && (
        <Dialog open onOpenChange={() => setDocument(null)}>
          <DialogContent className="modal-content">
            <DialogTitle>{document.name}</DialogTitle>
            <DialogDescription>{document.size} · Simulated upload</DialogDescription>
            <p className="text-xs text-muted-foreground leading-6">
              Only file information is saved in this prototype. File content is not uploaded or
              stored, so no document preview or download is available.
            </p>
            <Button variant="outline" onClick={() => setDocument(null)}>
              Close
            </Button>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
function VaultEditor({
  item,
  type,
  projectId,
  onClose,
}: {
  item: VaultItem | null;
  type: VaultItem["type"];
  projectId: string | null;
  onClose: () => void;
}) {
  const { data, saveVault } = useWorkspace();
  const [kind, setKind] = useState(item?.type ?? type);
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const val = (k: string) => String(f.get(k) ?? "").trim();
    saveVault({
      id: item?.id ?? crypto.randomUUID(),
      type: kind,
      projectId: val("projectId"),
      name: val("name"),
      url: val("url"),
      username: kind === "credential" ? "demo@example.com" : "",
      notes: val("notes"),
      size: item?.size ?? "Demo file",
      ...(kind === "document"
        ? {
            uploaded: item?.uploaded ?? dateOffset(0),
            fileCategory: item?.fileCategory ?? "Project documents",
          }
        : {}),
    });
    onClose();
  }
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="modal-content">
        <DialogTitle>{item ? "Edit vault item" : "Add to project vault"}</DialogTitle>
        <DialogDescription>Dummy data and simulated files only.</DialogDescription>
        <form onSubmit={submit}>
          <div className="form-grid">
            <Field label="Project" full>
              <select
                name="projectId"
                className="field-input"
                required
                defaultValue={item?.projectId ?? projectId ?? data.projects[0]?.id}
              >
                {data.projects.map((p) => (
                  <option value={p.id} key={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Item type" full>
              <select
                className="field-input"
                value={kind}
                onChange={(e) => setKind(e.target.value as VaultItem["type"])}
              >
                {types.map((t) => (
                  <option value={t.key} key={t.key}>
                    {t.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={kind === "credential" ? "Platform name" : "Title / file name"} full>
              <input name="name" required className="field-input" defaultValue={item?.name} />
            </Field>
            {(kind === "credential" || kind === "link") && (
              <Field label="URL" full>
                <input
                  name="url"
                  type="url"
                  className="field-input"
                  defaultValue={item?.url}
                  placeholder="https://example.com"
                  required={kind === "link"}
                />
              </Field>
            )}
            {kind === "credential" && (
              <>
                <Field label="Demo username / email" full>
                  <input className="field-input" readOnly value="demo@example.com" />
                </Field>
                <Field label="Demo password" full>
                  <input className="field-input" type="password" readOnly value="DEMO-PASSWORD" />
                </Field>
              </>
            )}
            <Field label={kind === "instruction" ? "Special instructions" : "Notes"} full>
              <textarea
                className="field-input"
                name="notes"
                defaultValue={item?.notes}
                required={kind === "instruction"}
              />
            </Field>
          </div>
          <div className="form-actions">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={!data.projects.length}>
              <Check />
              Save item
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
