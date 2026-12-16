"use client";

import { useEffect, useState } from "react";
import HomeExperience from "./HomeExperience";

export default function HomePage() {
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let active = true;
    import("./site-interactions")
      .then(() => {
        // Use an app-specific event. Redispatching DOMContentLoaded can rerun
        // Next.js and Webpack startup listeners after hydration.
        if (active) document.dispatchEvent(new Event("pureaqua:ready"));
      })
      .catch(() => {
        if (active) setLoadError(true);
      });
    return () => { active = false; };
  }, []);

  if (loadError) {
    return (
      <main className="min-h-screen bg-white px-6 py-20 text-center text-slate-800">
        <h1 className="text-2xl font-bold">Pure Aqua is temporarily unavailable</h1>
        <p className="mt-3">Refresh this page to try loading the website again.</p>
      </main>
    );
  }

  return <main className="min-h-screen w-full bg-white text-slate-900"><HomeExperience /></main>;
}
