// Shared by the client Sidebar and the server layout that renders the pre-paint script.
// Plain module (no "use client") so Server Components can import the values.

export const SIDEBAR_STORAGE_KEY = "gestion-arca:sidebar-pinned";
export const SIDEBAR_NARROW_QUERY = "(max-width: 1023px)";

/** Inline script that sets `data-pinned` on its parent before first paint. */
export const SIDEBAR_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem(${JSON.stringify(SIDEBAR_STORAGE_KEY)});var p=s===null?!window.matchMedia(${JSON.stringify(SIDEBAR_NARROW_QUERY)}).matches:s==="true";document.currentScript.parentElement.setAttribute("data-pinned",String(p))}catch(e){}})()`;
