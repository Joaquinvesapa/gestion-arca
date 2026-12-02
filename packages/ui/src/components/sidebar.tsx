"use client";

import { cn } from "@gestion-arca/ui/lib/utils";
import { Pin } from "lucide-react";
import * as React from "react";

const STORAGE_KEY = "gestion-arca:sidebar-pinned";
const NARROW_QUERY = "(max-width: 1023px)";

/**
 * Runs before first paint (inline, right after the shell opens) so a stored
 * "unpinned" choice never flashes the pinned layout. The server always
 * renders pinned; React reconciles the same value on mount.
 */
const INIT_SCRIPT = `(function(){try{var s=localStorage.getItem(${JSON.stringify(STORAGE_KEY)});var p=s===null?!window.matchMedia(${JSON.stringify(NARROW_QUERY)}).matches:s==="true";document.currentScript.parentElement.setAttribute("data-pinned",String(p))}catch(e){}})()`;

type SidebarContextValue = { pinned: boolean; togglePinned: () => void };

const SidebarContext = React.createContext<SidebarContextValue | null>(null);

function useSidebar(): SidebarContextValue {
  const ctx = React.useContext(SidebarContext);
  if (!ctx) throw new Error("Sidebar components must be rendered inside <Sidebar>");
  return ctx;
}

function readPinned(): boolean {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored !== null) return stored === "true";
  } catch {
    // Storage unavailable: fall back to the viewport rule.
  }
  return !window.matchMedia(NARROW_QUERY).matches;
}

const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** The server (and the first client render) assume pinned; React re-syncs before paint. */
function getServerPinned(): boolean {
  return true;
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || target.closest("input, textarea, select") !== null;
}

type SidebarProps = {
  /** Panel content: SidebarHeader, SidebarNav, SidebarFooter. */
  children: React.ReactNode;
  /** Page content, placed in the main column next to the sidebar. */
  content: React.ReactNode;
  "aria-label"?: string;
};

function Sidebar({ children, content, "aria-label": ariaLabel = "Barra lateral" }: SidebarProps) {
  const pinned = React.useSyncExternalStore(subscribe, readPinned, getServerPinned);

  const togglePinned = React.useCallback(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, String(!readPinned()));
    } catch {
      // Not persisted; the choice is not kept.
    }
    for (const listener of listeners) listener();
  }, []);

  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "[" || event.repeat) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (isTypingTarget(event.target)) return;
      togglePinned();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [togglePinned]);

  const value = React.useMemo(() => ({ pinned, togglePinned }), [pinned, togglePinned]);

  return (
    <SidebarContext.Provider value={value}>
      <div className="sb-shell" data-pinned={String(pinned)} suppressHydrationWarning>
        {/* Server-only: the browser runs it once while parsing; React never re-executes it. */}
        {typeof window === "undefined" ? (
          <script dangerouslySetInnerHTML={{ __html: INIT_SCRIPT }} suppressHydrationWarning />
        ) : null}
        <aside className="sb-side" aria-label={ariaLabel}>
          <div className="sb-panel">{children}</div>
        </aside>
        {content}
      </div>
    </SidebarContext.Provider>
  );
}

type SidebarHeaderProps = {
  /** Brand block (usually a link with a stamp and a SidebarLabel). */
  children: React.ReactNode;
};

function SidebarHeader({ children }: SidebarHeaderProps) {
  const { pinned, togglePinned } = useSidebar();
  return (
    <div className="sb-head">
      {children}
      <button
        type="button"
        className="sb-pin"
        aria-pressed={pinned}
        title={
          pinned
            ? "Desfijar: se achica a íconos y se abre al pasar el mouse ( [ )"
            : "Fijar barra lateral ( [ )"
        }
        onClick={togglePinned}
      >
        <Pin aria-hidden="true" />
        <span className="sr-only">Fijar barra lateral</span>
      </button>
    </div>
  );
}

/** Text that fades out when the sidebar is collapsed. */
function SidebarLabel({ className, ...props }: React.ComponentProps<"span">) {
  return <span className={cn("sb-lbl", className)} {...props} />;
}

function SidebarNav({ className, ...props }: React.ComponentProps<"nav">) {
  return <nav className={cn("sb-nav", className)} {...props} />;
}

function SidebarList({ className, ...props }: React.ComponentProps<"ul">) {
  return <ul className={className} {...props} />;
}

/** Group title; becomes a short divider when the sidebar is collapsed. */
function SidebarGroupLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="sb-group">
      <span className="sb-lbl">{children}</span>
    </div>
  );
}

type SidebarItemProps = {
  icon: React.ReactNode;
  label: string;
  /** Without href the item is a plain button (or disabled when `disabled`). */
  href?: string;
  /** Not available yet: not a link, announced as disabled, shows "Próximamente". */
  disabled?: boolean;
  active?: boolean;
  /** Small muted number at the end (e.g. clients). */
  count?: React.ReactNode;
  /** Pill at the end (e.g. "1 en curso"). */
  badge?: React.ReactNode;
  /** Dot over the icon, visible even when collapsed. */
  live?: boolean;
  /** Link component, e.g. next/link. Defaults to <a>. */
  linkComponent?: React.ElementType;
  onClick?: React.MouseEventHandler<HTMLElement>;
};

function SidebarItem({
  icon,
  label,
  href,
  disabled = false,
  active = false,
  count,
  badge,
  live = false,
  linkComponent,
  onClick,
}: SidebarItemProps) {
  const body = (
    <>
      <span className="sb-icon" aria-hidden="true">
        {icon}
        {live ? <span className="sb-dot" /> : null}
      </span>
      <span className="sb-text sb-lbl">
        <span>{label}</span>
        {disabled ? <span className="sb-soon">Próximamente</span> : null}
      </span>
      {count != null ? <span className="sb-count sb-lbl tabular-nums">{count}</span> : null}
      {badge != null ? <span className="sb-live sb-lbl tabular-nums">{badge}</span> : null}
    </>
  );

  if (disabled) {
    return (
      <li>
        <div aria-disabled="true" className="sb-item">
          {body}
        </div>
      </li>
    );
  }

  if (href) {
    const Link = linkComponent ?? "a";
    return (
      <li>
        <Link
          href={href}
          className="sb-item"
          aria-current={active ? "page" : undefined}
          onClick={onClick}
        >
          {body}
        </Link>
      </li>
    );
  }

  return (
    <li>
      <button
        type="button"
        className="sb-item"
        aria-current={active ? "page" : undefined}
        onClick={onClick}
      >
        {body}
      </button>
    </li>
  );
}

function SidebarFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("sb-foot", className)} {...props} />;
}

/** Button shaped like a nav item, for footer actions (theme toggle). */
function SidebarButton({
  icon,
  label,
  ...props
}: { icon: React.ReactNode; label: string } & Omit<React.ComponentProps<"button">, "children">) {
  return (
    <button type="button" className="sb-item" {...props}>
      <span className="sb-icon" aria-hidden="true">
        {icon}
      </span>
      <span className="sb-text sb-lbl">
        <span>{label}</span>
      </span>
    </button>
  );
}

type SidebarUserProps = {
  name: string;
  detail?: string;
  /** Trailing action (e.g. a sign-out form with an icon button). */
  action?: React.ReactNode;
};

function SidebarUser({ name, detail, action }: SidebarUserProps) {
  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "?";
  return (
    <div className="sb-user">
      <span className="sb-avatar" aria-hidden="true">
        {initials}
      </span>
      <div className="sb-user-text sb-lbl">
        <b>{name}</b>
        {detail ? <span>{detail}</span> : null}
      </div>
      {action ? <div className="sb-lbl">{action}</div> : null}
    </div>
  );
}

// Icons for the app shell, re-exported so apps do not need their own lucide-react dependency.
export { Folder, LayoutDashboard, LogOut, Play, SlidersHorizontal, Users } from "lucide-react";

export {
  Sidebar,
  SidebarButton,
  SidebarFooter,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarItem,
  SidebarLabel,
  SidebarList,
  SidebarNav,
  SidebarUser,
  useSidebar,
};
