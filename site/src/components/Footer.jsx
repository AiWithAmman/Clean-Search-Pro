import { Link } from "react-router-dom";

const Footer = () => (
  <footer className="wrap bottom" data-testid="site-footer">
    <span>Clean Search Pro, 2026</span>
    <Link to="/privacy-policy" data-testid="footer-privacy">Privacy policy</Link>
  </footer>
);

export default Footer;
