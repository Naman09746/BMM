import { useEffect } from "react";
import { useLocation } from "react-router-dom";

export function usePageTitle(title, description) {
  const location = useLocation();
  useEffect(() => {
    document.title = title;
    const set = (selector, value) => {
      if (!value) return;
      const tag = document.querySelector(selector);
      if (tag) tag.setAttribute("content", value);
    };
    set('meta[property="og:title"]', title);
    set('meta[name="twitter:title"]', title);
    if (description) {
      set('meta[name="description"]', description);
      set('meta[property="og:description"]', description);
      set('meta[name="twitter:description"]', description);
    }
    const canonicalUrl = `https://bdsmarvel.com${location.pathname === "/" ? "/" : location.pathname}`;
    set('meta[property="og:url"]', canonicalUrl);
    const canon = document.querySelector('link[rel="canonical"]');
    if (canon) canon.setAttribute("href", canonicalUrl);
  }, [title, description, location.pathname]);
}
