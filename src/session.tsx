import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { endSession, resumeSession, type DataSource } from "./fhir/source";
import { getLocale } from "./i18n";

interface Session {
  source: DataSource | null;
  booting: boolean;
  setSource: (s: DataSource | null) => void;
  switchPatient: (id: string) => void;
  signOut: () => void;
}

const Ctx = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [source, setSource] = useState<DataSource | null>(null);
  const [booting, setBooting] = useState(true);
  useEffect(() => {
    // /callback finishes the SMART launch itself.
    if (window.location.pathname === "/callback") {
      setBooting(false);
      return;
    }
    resumeSession()
      .then(setSource)
      .finally(() => setBooting(false));
  }, []);
  const signOut = () => {
    endSession();
    setSource(null);
  };
  const switchPatient = (id: string) => {
    if (source && id !== source.patientId) setSource(source.withPatient(id));
  };
  return <Ctx.Provider value={{ source, booting, setSource, switchPatient, signOut }}>{children}</Ctx.Provider>;
}

export function useSession() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useSession outside SessionProvider");
  return s;
}

export function useSource(): DataSource {
  const { source } = useSession();
  if (!source) throw new Error("No active session");
  return source;
}

export function usePatient() {
  const source = useSource();
  return useQuery({ queryKey: [source.provider.id, source.patientId, "Patient"], queryFn: () => source.getPatient() });
}

/** Fetch resources of one type for the current patient, mapped to view models. */
export function useResources<R extends fhir4.Resource, VM>(
  type: R["resourceType"],
  map: (r: R) => VM,
  opts: { query?: string; filter?: (r: R) => boolean } = {},
) {
  const source = useSource();
  return useQuery({
    queryKey: [source.provider.id, source.patientId, type, opts.query ?? "", getLocale()],
    queryFn: async () => {
      if (!(await source.supports(type as fhir4.FhirResource["resourceType"]))) return { supported: false as const, items: [] as VM[] };
      const all = await source.search<R>(type, opts.query);
      return { supported: true as const, items: (opts.filter ? all.filter(opts.filter) : all).map(map) };
    },
  });
}

export function usePatients() {
  const source = useSource();
  return useQuery({ queryKey: [source.provider.id, "patients", getLocale()], queryFn: () => source.listPatients() });
}

export function useSupports(type: fhir4.FhirResource["resourceType"]) {
  const source = useSource();
  return useQuery({ queryKey: [source.provider.id, "supports", type], queryFn: () => source.supports(type) });
}
