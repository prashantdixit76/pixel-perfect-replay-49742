import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  createDemoData,
  dateOffset,
  nextMonthlyDue,
  type WorkspaceData,
  type Project,
  type Task,
  type Report,
  type VaultItem,
} from "./models";
import { demoAuthService, workspaceService, type DemoSession } from "./services";
import { PLATFORM_EVENT } from "../owner/services";
interface Store {
  data: WorkspaceData;
  ready: boolean;
  session: DemoSession | null;
  setData: React.Dispatch<React.SetStateAction<WorkspaceData>>;
  signIn: (email: string, password: string, remember: boolean) => Promise<void>;
  enterDemo: () => void;
  signOut: () => void;
  saveProject: (p: Project) => void;
  deleteProject: (id: string) => void;
  saveTask: (t: Task) => void;
  deleteTask: (id: string) => void;
  completeTask: (id: string) => void;
  saveReport: (r: Report) => void;
  completeReport: (id: string) => void;
  saveVault: (v: VaultItem) => void;
  deleteVault: (id: string) => void;
}
const Context = createContext<Store | null>(null);
export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<WorkspaceData>(createDemoData);
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<DemoSession | null>(null);
  useEffect(() => {
    const current = demoAuthService.load();
    setData(workspaceService.load(current?.userId));
    setSession(current);
    setReady(true);
    const validate = () => {
      if (!demoAuthService.load()) {
        demoAuthService.signOut();
        setSession(null);
      }
    };
    window.addEventListener(PLATFORM_EVENT, validate);
    window.addEventListener("storage", validate);
    return () => {
      window.removeEventListener(PLATFORM_EVENT, validate);
      window.removeEventListener("storage", validate);
    };
  }, []);
  useEffect(() => {
    if (!ready || !session) return;
    try {
      workspaceService.save(data, session.userId);
    } catch {
      toast.error("Browser storage is full. Your latest changes could not be saved.");
    }
  }, [data, ready, session]);
  const activity = (
    d: WorkspaceData,
    text: string,
    projectId: string,
    kind: WorkspaceData["activities"][number]["kind"],
  ): WorkspaceData => ({
    ...d,
    activities: [
      { id: crypto.randomUUID(), text, projectId, date: new Date().toISOString(), kind },
      ...d.activities,
    ].slice(0, 200),
  });
  const saveProject = (p: Project) => {
    setData((d) =>
      activity(
        {
          ...d,
          projects: d.projects.some((v) => v.id === p.id)
            ? d.projects.map((v) => (v.id === p.id ? p : v))
            : [p, ...d.projects],
        },
        `${p.status === "Archived" && d.projects.find((v) => v.id === p.id)?.status !== "Archived" ? "Archived" : d.projects.some((v) => v.id === p.id) ? "Updated" : "Created"} ${p.name}`,
        p.id,
        "project",
      ),
    );
    toast.success("Project saved");
  };
  const deleteProject = (id: string) => {
    setData((d) => ({
      ...d,
      projects: d.projects.filter((p) => p.id !== id),
      tasks: d.tasks.filter((t) => t.projectId !== id),
      reports: d.reports.filter((r) => r.projectId !== id),
      vault: d.vault.filter((v) => v.projectId !== id),
      activities: d.activities.filter((a) => a.projectId !== id),
    }));
    toast.success("Project deleted");
  };
  const saveTask = (t: Task) => {
    setData((d) =>
      activity(
        {
          ...d,
          tasks: d.tasks.some((v) => v.id === t.id)
            ? d.tasks.map((v) => (v.id === t.id ? t : v))
            : [t, ...d.tasks],
        },
        `${d.tasks.find((v) => v.id === t.id)?.due !== t.due && d.tasks.some((v) => v.id === t.id) ? "Changed task deadline for" : t.status === "Completed" && d.tasks.find((v) => v.id === t.id)?.status !== "Completed" ? "Completed" : d.tasks.some((v) => v.id === t.id) ? "Updated" : "Created"} ${t.title}`,
        t.projectId,
        "task",
      ),
    );
    toast.success("Task saved");
  };
  const deleteTask = (id: string) => {
    setData((d) => ({ ...d, tasks: d.tasks.filter((t) => t.id !== id) }));
    toast.success("Task deleted");
  };
  const completeTask = (id: string) => {
    setData((d) => {
      const t = d.tasks.find((v) => v.id === id);
      if (!t) return d;
      const completed = t.status !== "Completed";
      return activity(
        {
          ...d,
          tasks: d.tasks.map((v) =>
            v.id === id
              ? {
                  ...v,
                  status: completed ? "Completed" : "Pending",
                  completed: completed ? dateOffset(0) : null,
                }
              : v,
          ),
        },
        `${completed ? "Completed" : "Reopened"} ${t.title}`,
        t.projectId,
        "task",
      );
    });
  };
  const saveReport = (r: Report) => {
    setData((d) => ({
      ...d,
      reports: d.reports.some((v) => v.id === r.id)
        ? d.reports.map((v) => (v.id === r.id ? r : v))
        : [r, ...d.reports],
    }));
    toast.success("Report schedule saved");
  };
  const completeReport = (id: string) => {
    setData((d) => {
      const report = d.reports.find((r) => r.id === id);
      if (!report || report.status === "Completed") return d;
      const nextDue = nextMonthlyDue(report.due);
      return activity(
        {
          ...d,
          reports: [
            ...d.reports.map((r) => (r.id === id ? { ...r, status: "Completed" as const } : r)),
            ...(report.recurring
              ? [
                  {
                    ...report,
                    id: crypto.randomUUID(),
                    due: nextDue,
                    status: "Pending" as const,
                    url: "",
                    notes: "",
                  },
                ]
              : []),
          ],
        },
        "Completed monthly report",
        report.projectId,
        "report",
      );
    });
    toast.success("Report marked complete");
  };
  return (
    <Context.Provider
      value={{
        data,
        ready,
        session,
        setData,
        signIn: async (e, p, r) => {
          const next = await demoAuthService.signIn(e, p, r);
          setData(workspaceService.load(next.userId));
          setSession(next);
        },
        enterDemo: () => {
          const next = demoAuthService.enterDemo();
          setData(workspaceService.load(next.userId));
          setSession(next);
        },
        signOut: () => {
          demoAuthService.signOut();
          setSession(null);
        },
        saveProject,
        deleteProject,
        saveTask,
        deleteTask,
        completeTask,
        saveReport,
        completeReport,
        saveVault: (v) => {
          setData((d) =>
            activity(
              {
                ...d,
                vault: d.vault.some((i) => i.id === v.id)
                  ? d.vault.map((i) => (i.id === v.id ? v : i))
                  : [v, ...d.vault],
              },
              `${v.type === "document" ? "Uploaded file" : "Updated vault record"}: ${v.name}`,
              v.projectId,
              v.type === "document" ? "file" : "project",
            ),
          );
          toast.success("Vault item saved");
        },
        deleteVault: (id) => {
          setData((d) => ({ ...d, vault: d.vault.filter((v) => v.id !== id) }));
          toast.success("Vault item removed");
        },
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useWorkspace() {
  const store = useContext(Context);
  if (!store) throw new Error("WorkspaceProvider is required");
  return store;
}
