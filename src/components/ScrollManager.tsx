import { useEffect, useLayoutEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

const saved = new Map<string, number>();

/** New pages open at the top; Back/Forward returns to where you were on that page. */
export default function ScrollManager() {
  const location = useLocation();
  const navType = useNavigationType();

  useEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  }, []);

  useLayoutEffect(() => {
    const key = location.key;
    const y = navType === "POP" ? saved.get(key) ?? 0 : 0;
    window.scrollTo(0, y);
    // Content may still be loading on Back; try again once it has rendered.
    const t = navType === "POP" && y ? window.setTimeout(() => window.scrollTo(0, y), 150) : undefined;
    const onScroll = () => saved.set(key, window.scrollY);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (t) clearTimeout(t);
      window.removeEventListener("scroll", onScroll);
    };
  }, [location.key, navType]);

  return null;
}
