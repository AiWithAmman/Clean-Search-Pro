import { Link } from "react-router-dom";
import "../styles/site.css";

const Nav = () => (
  <nav className="wrap top" data-testid="site-nav">
    <Link to="/" className="brand" data-testid="nav-logo">
      <img src="/icon.svg" alt="" />
      Clean Search Pro
    </Link>
    <Link to="/privacy-policy" data-testid="nav-privacy">Privacy</Link>
  </nav>
);

export default Nav;
