import { Link } from "react-router-dom";

// The one way Haleo's name is drawn as a mark: lower-case "haleo" in Fraunces,
// with an amber full stop. Every header, footer, card and print uses this, so
// the brand never drifts. In a sentence, the name is written "Haleo".
// Styles: .haleo-wordmark in src/index.css (works inside and outside .hl).

type Props = {
  /** Where it links. Default "/". Pass null for a mark that isn't a link (print, images). */
  to?: string | null;
  className?: string;
  /** For an in-page link, such as "#top" on the homepage. */
  href?: string;
  label?: string;
  /** On a dark card: cream letters, bright amber stop. */
  inverse?: boolean;
  /** Size in px (or any CSS length). Default 1.5rem. */
  size?: number | string;
};

export const WORDMARK_INK = "#26211a";
export const WORDMARK_DOT = "#b45309";

export default function Wordmark({ to = "/", href, className = "", label = "Haleo, home", inverse = false, size }: Props) {
  const inner = (
    <>
      haleo<span className="haleo-wordmark-dot" style={inverse ? { color: "#f59e0b" } : undefined}>.</span>
    </>
  );
  const cls = `haleo-wordmark ${className}`.trim();
  const style = inverse || size !== undefined ? { ...(inverse ? { color: "#fbf8f2" } : {}), ...(size !== undefined ? { fontSize: size } : {}) } : undefined;
  if (href)
    return (
      <a className={cls} style={style} href={href} aria-label={label}>
        {inner}
      </a>
    );
  if (to === null)
    return (
      <span className={cls} style={style} aria-label="Haleo">
        {inner}
      </span>
    );
  return (
    <Link className={cls} style={style} to={to} aria-label={label}>
      {inner}
    </Link>
  );
}
