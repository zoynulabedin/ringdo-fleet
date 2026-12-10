import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Form,
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
  useNavigation,
} from "react-router";
import { useWorkspace } from "../components/shell";
import { Icon } from "../components/icon";
import { initials } from "../lib/domain";
import { FleetOperationsProvider } from "./operations";
import { FleetAppearanceSelect, useFleetAppearance } from "./appearance";
import {
  NotificationsProvider,
  useUnreadFleetNotifications,
} from "./assistance";
import {
  categoryLabels,
  fleetGroups,
  fleetNav,
  previewHref,
  sampleCompanies,
  type FleetScope,
  type PreviewCompany,
} from "./navigation";

const personalSections = ["home", "support", "settings"];

export function FleetFrame({ scope }: { scope: FleetScope | null }) {
  const { preview } = useWorkspace();
  if (preview && scope) {
    const company = sampleCompanies[scope.workspaceId];
    return (
      <FleetOperationsProvider
        workspaceId={scope.workspaceId}
        categories={company.categories}
      >
        <NotificationsProvider
          workspaceId={scope.workspaceId}
          allowedSections={company.sections}
        >
          <FleetLayout scope={scope} />
        </NotificationsProvider>
      </FleetOperationsProvider>
    );
  }
  return <FleetLayout scope={null} />;
}

function Navigation({
  scope,
  onChoose,
}: {
  scope: FleetScope | null;
  onChoose?: () => void;
}) {
  const { t, language, href, user, previewName } = useWorkspace();
  const navigate = useNavigate();
  const company = scope ? sampleCompanies[scope.workspaceId] : null;
  const sections = company?.sections ?? personalSections;
  const displayName =
    user?.name ||
    (scope
      ? previewName || t("Preview member", "প্রিভিউ সদস্য")
      : t("Guest workspace", "অতিথি ওয়ার্কস্পেস"));
  const go = () => {
    onChoose?.();
  };
  return (
    <>
      <Link
        className="fleet-brand"
        to={href("/")}
        onClick={go}
        aria-label="Ringdo Fleet"
      >
        <span className="brand-mark" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="fleet-wordmark">
          ringdo<span>fleet</span>
        </span>
      </Link>
      {company && scope ? (
        <label className="fleet-company">
          <Icon name="building" size={20} />
          <span>
            <small>{company.role[language]}</small>
            <strong>{company.name[language]}</strong>
          </span>
          <Icon name="down" size={14} />
          <select
            aria-label={t("Sample company", "নমুনা প্রতিষ্ঠান")}
            value={scope.workspaceId}
            onChange={(e) => {
              const workspaceId = e.target.value as PreviewCompany;
              void navigate(previewHref("/", { workspaceId, category: "all" }));
              go();
            }}
          >
            {Object.entries(sampleCompanies).map(([id, c]) => (
              <option key={id} value={id}>
                {c.name[language]} · {c.role[language]}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <div className="fleet-company personal">
          <Icon name="building" size={20} />
          <span>
            <small>{t("Workspace", "ওয়ার্কস্পেস")}</small>
            <strong>{t("Fleet & logistics", "ফ্লিট ও লজিস্টিকস")}</strong>
          </span>
        </div>
      )}
      <nav className="fleet-menu" aria-label={t("Main navigation", "মূল মেনু")}>
        {Object.entries(fleetGroups).map(([group, title]) => {
          const items = fleetNav.filter(
            (n) => n.group === group && sections.includes(n.id),
          );
          return (
            items.length > 0 && (
              <div className="fleet-menu-group" key={group}>
                <h2>{title[language]}</h2>
                {items.map((item) => (
                  <NavLink
                    key={item.id}
                    end
                    to={href(
                      item.id === "home" ? "/" : "/workspace/" + item.id,
                    )}
                    onClick={go}
                    title={item.title[language]}
                    aria-label={item.title[language]}
                  >
                    <Icon name={item.icon} size={17} />
                    <span>{item.title[language]}</span>
                  </NavLink>
                ))}
              </div>
            )
          );
        })}
      </nav>
      <div className="fleet-person">
        <span className="fleet-avatar">{initials(displayName)}</span>
        <span>
          <strong>{displayName}</strong>
          <small>
            {company?.role[language] ??
              (user
                ? t("Signed in", "সাইন ইন করা আছে")
                : t("Signed out", "সাইন আউট করা আছে"))}
          </small>
        </span>
        {user ? (
          <Form method="post" action="/logout">
            <button aria-label={t("Sign out", "সাইন আউট")}>
              <Icon name="logout" size={17} />
            </button>
          </Form>
        ) : (
          <Link to="/login" aria-label={t("Sign in", "সাইন ইন")}>
            <Icon name="arrow" size={17} />
          </Link>
        )}
      </div>
    </>
  );
}

function MobileNavigation({
  children,
  close,
}: {
  children: ReactNode;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { t } = useWorkspace();
  useEffect(() => {
    const el = dialog.current;
    const trigger = document.activeElement as HTMLElement | null;
    el?.showModal();
    return () => {
      el?.close();
      trigger?.focus();
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      className="fleet-drawer"
      aria-label={t("Workspace navigation", "ওয়ার্কস্পেস মেনু")}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="fleet-side">
        <button
          className="drawer-close"
          onClick={close}
          aria-label={t("Close navigation", "মেনু বন্ধ করুন")}
        >
          <Icon name="close" size={20} />
        </button>
        {children}
      </div>
    </dialog>
  );
}

function FleetLayout({ scope }: { scope: FleetScope | null }) {
  const { t, language, setLanguage, href } = useWorkspace();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const navigation = useNavigation();
  const [compact, setCompact] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [offline, setOffline] = useState(false);
  const appearance = useFleetAppearance();
  const unread = useUnreadFleetNotifications();
  const section = pathname.split("/")[2] ?? "home";
  const item = fleetNav.find((n) => n.id === section);
  const company = scope && sampleCompanies[scope.workspaceId];
  const categoryApplies = ![
    "onboarding",
    "support",
    "notifications",
    "settings",
  ].includes(section);
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  useEffect(() => {
    try {
      setCompact(localStorage.getItem("ringdo-fleet-compact") === "true");
    } catch {}
  }, []);
  return (
    <div
      className={`portal-app portal-fleet fleet-frame ${compact ? "is-compact" : ""}`}
      data-theme={appearance.theme}
    >
      <a href="#main-content" className="skip-link">
        {t("Skip to content", "মূল বিষয়ে যান")}
      </a>
      <aside className="fleet-side fleet-desktop-side">
        <Navigation scope={scope} />
      </aside>
      {drawer && (
        <MobileNavigation close={() => setDrawer(false)}>
          <Navigation scope={scope} onChoose={() => setDrawer(false)} />
        </MobileNavigation>
      )}
      <div className="main-column">
        <header className="fleet-topbar">
          <div className="fleet-breadcrumb">
            <button
              className="fleet-icon desktop-toggle"
              aria-expanded={!compact}
              aria-label={t("Toggle sidebar", "সাইডবার বদলান")}
              onClick={() => {
                setCompact(!compact);
                try {
                  localStorage.setItem(
                    "ringdo-fleet-compact",
                    String(!compact),
                  );
                } catch {}
              }}
            >
              <Icon name="menu" size={18} />
            </button>
            <button
              className="fleet-icon drawer-toggle"
              aria-label={t("Open navigation", "মেনু খুলুন")}
              onClick={() => setDrawer(true)}
            >
              <Icon name="menu" />
            </button>
            <span>{t("Workspace", "ওয়ার্কস্পেস")}</span>
            <i aria-hidden="true">/</i>
            <strong>{item?.title[language]}</strong>
          </div>
          <div className="fleet-controls">
            <button
              className="fleet-language"
              onClick={() => setLanguage(language === "en" ? "bn" : "en")}
            >
              {language === "en" ? "বাংলা" : "English"}
            </button>
            <FleetAppearanceSelect appearance={appearance} t={t} />
            {scope && (
              <Link
                className="fleet-icon fleet-bell"
                to={href("/workspace/notifications")}
                aria-label={t(
                  `Notifications, ${unread} unread`,
                  `বিজ্ঞপ্তি, ${unread}টি অপঠিত`,
                )}
              >
                <Icon name="bell" size={18} />
                {unread > 0 && <i />}
              </Link>
            )}
          </div>
        </header>
        {scope && (
          <div className="fleet-contextbar">
            <span className="demo-indicator">
              <i />
              {t("Interactive preview", "ইন্টার‌্যাক্টিভ প্রিভিউ")}
            </span>
            <span className="preview-explanation">
              {t(
                "Sample records · Changes reset on reload",
                "নমুনা তথ্য · রিলোড করলে পরিবর্তন মুছে যাবে",
              )}
            </span>
            <Link to="/">
              {t("Exit preview", "প্রিভিউ বন্ধ করুন")}{" "}
              <Icon name="external" size={13} />
            </Link>
          </div>
        )}
        {offline && (
          <div className="fleet-offline" role="status">
            <Icon name="warning" size={16} />
            {t(
              "Offline. Displayed records may be out of date.",
              "অফলাইন। প্রদর্শিত তথ্য পুরোনো হতে পারে।",
            )}
          </div>
        )}
        <main
          className="content fleet-content"
          id="main-content"
          tabIndex={-1}
          aria-busy={navigation.state !== "idle"}
        >
          {company && scope && categoryApplies && (
            <div className="fleet-scopebar">
              <span>
                <Icon name="building" size={15} />
                {company.name[language]}
              </span>
              <label>
                <Icon name="filter" size={14} />
                <select
                  aria-label={t("Service category", "সেবার ধরন")}
                  value={scope.category}
                  onChange={(e) =>
                    void navigate(
                      previewHref(pathname, {
                        ...scope,
                        category: e.target.value as FleetScope["category"],
                      }),
                    )
                  }
                >
                  <option value="all">{t("All categories", "সব বিভাগ")}</option>
                  {company.categories.map((c) => (
                    <option value={c} key={c}>
                      {categoryLabels[c][language]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
