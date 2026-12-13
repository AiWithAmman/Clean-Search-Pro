import { useEffect } from "react";
import Nav from "../components/Nav";
import Footer from "../components/Footer";

const CONTACT = "cleansearchpro@gmail.com";

const sections = [
  ["The short version", ["Clean Search Pro does not collect, send, sell or share your personal data. It has no account, analytics or crash reporting, and it makes no requests to our servers."]],
  ["What the extension reads", [
    "To hide ads, popups and AI answers, it looks at the content of the web pages you visit. This happens inside your browser and nothing is copied or sent anywhere.",
    "To close a cookie banner, it may press the banner's Reject button for you. It never presses Accept.",
    "When you open the popup, it reads the current tab's address to show the site name. It does not keep a history.",
  ]],
  ["What it stores", [
    "Your settings are saved in Chrome sync storage. If you are signed in to Chrome, Google may sync them between your devices under Google's own privacy policy.",
    "Block counts are saved on your device. Removing the extension deletes this data.",
  ]],
  ["Permissions", [
    "Access to all websites: needed to hide ads and popups on the pages you visit.",
    "declarativeNetRequest: blocks requests to a fixed list of ad networks inside Chrome.",
    "storage: saves your settings and counts.",
    "activeTab: shows the current site name and reloads the tab when you ask.",
  ]],
  ["Changes", ["If this policy changes, we will update this page and the date above."]],
];

const PrivacyPolicy = () => {
  useEffect(() => { window.scrollTo(0, 0); }, []);

  return (
    <div className="site" data-testid="privacy-page">
      <Nav />
      <main className="wrap doc">
        <h1>Privacy policy</h1>
        <p>Last updated: December 12, 2026</p>
        {sections.map(([title, paragraphs]) => (
          <section key={title}>
            <h2>{title}</h2>
            {paragraphs.map((text) => <p key={text}>{text}</p>)}
          </section>
        ))}
        <h2>Contact</h2>
        <p><a href={`mailto:${CONTACT}`} data-testid="contact-cta">{CONTACT}</a></p>
      </main>
      <Footer />
    </div>
  );
};

export default PrivacyPolicy;
