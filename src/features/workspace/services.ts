import { createDemoData, type WorkspaceData } from "./models";
const DATA_KEY = "nwp-workspace-v1";
const SESSION_KEY = "nwp-demo-session";
export interface DemoSession {
  email: string;
  demo: true;
}
// Replace these adapters with authenticated API calls when a real backend is connected.
export const workspaceService = {
  load(): WorkspaceData {
    try {
      const raw = localStorage.getItem(DATA_KEY);
      if (raw) {
        const data = JSON.parse(raw) as WorkspaceData;
        if (Array.isArray(data.projects) && Array.isArray(data.tasks) && data.profile) return data;
      }
    } catch {
      /* fall back to the demo seed */
    }
    return createDemoData();
  },
  save(data: WorkspaceData) {
    localStorage.setItem(DATA_KEY, JSON.stringify(data));
  },
};
export const demoAuthService = {
  load(): DemoSession | null {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY);
      return raw ? (JSON.parse(raw) as DemoSession) : null;
    } catch {
      return null;
    }
  },
  async signIn(email: string, password: string, remember: boolean): Promise<DemoSession> {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid email address.");
    if (password.length < 6) throw new Error("Use at least 6 characters for the demo password.");
    await new Promise((resolve) => setTimeout(resolve, 550));
    const session: DemoSession = { email, demo: true };
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, JSON.stringify(session));
    return session;
  },
  enterDemo(): DemoSession {
    const session: DemoSession = { email: "prashant@example.com", demo: true };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return session;
  },
  signOut() {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  },
};
