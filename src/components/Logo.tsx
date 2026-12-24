import Wordmark from "./Wordmark";

/** The site header and footer mark. Same as every other screen: "haleo." */
const Logo = ({ className = "" }: { className?: string }) => <Wordmark className={className} />;

export default Logo;
