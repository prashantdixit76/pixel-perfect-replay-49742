import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { createOwnerData, type OwnerData } from "./models";
import { ownerService, PLATFORM_EVENT } from "./services";
const Context = createContext<{ data: OwnerData; ready: boolean } | null>(null);
export function OwnerProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState(createOwnerData);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const refresh = () => setData(ownerService.load());
    refresh();
    setReady(true);
    window.addEventListener(PLATFORM_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(PLATFORM_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  return <Context.Provider value={{ data, ready }}>{children}</Context.Provider>;
}
export function useOwner() {
  const store = useContext(Context);
  if (!store) throw new Error("OwnerProvider required");
  return store;
}
