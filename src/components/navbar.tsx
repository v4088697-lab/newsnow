import { fixedColumnIds, metadata } from "@shared/metadata"
import { Link, useLocation } from "@tanstack/react-router"
import { useLocale } from "~/i18n"
import { currentColumnIDAtom } from "~/atoms"

export function NavBar() {
  const { locale, t } = useLocale()
  const { pathname } = useLocation()
  const currentId = useAtomValue(currentColumnIDAtom)
  const { toggle } = useSearchBar()
  return (
    <nav
      aria-label={t("News navigation")}
      className={$([
        "news-nav flex items-center p-3 rounded-2xl bg-primary/1 text-sm max-w-full overflow-x-auto whitespace-nowrap",
        "shadow shadow-primary/20 hover:shadow-primary/50 transition-shadow-500",
      ])}
      dir={locale === "ar" ? "rtl" : "ltr"}
    >
      <button
        type="button"
        onClick={() => toggle(true)}
        className={$(
          "px-2 hover:(bg-primary/10 rounded-md) op-70 dark:op-90",
          "cursor-pointer transition-all",
        )}
      >
        {t("Browse sources")}
      </button>
      {fixedColumnIds.map(columnId => (
        <Link
          key={columnId}
          to="/c/$column"
          params={{ column: columnId }}
          className={$(
            "px-2 hover:(bg-primary/10 rounded-md) cursor-pointer transition-all",
            pathname === `/c/${columnId}` || (pathname === "/" && columnId === currentId) ? "color-primary font-bold" : "op-70 dark:op-90",
          )}
        >
          {t(metadata[columnId].name)}
        </Link>
      ))}
      {[["/guides", "Guides"], ["/blog", "Blog"]].map(([href, label]) => <a key={href} href={href} aria-current={pathname === href || (href === "/blog" && pathname.startsWith("/blog/")) ? "page" : undefined} className="px-2 hover:bg-primary/10 rounded-md">{t(label)}</a>)}
    </nav>
  )
}
