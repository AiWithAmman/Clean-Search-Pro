import Nav from "../components/Nav";
import Footer from "../components/Footer";
import Stage from "../components/Stage";

const STORE_URL = "";

const features = [
  ["Blocks ads", "Stops common ad networks from loading and hides the empty boxes they leave behind."],
  ["Closes popups", "Rejects or hides cookie banners and gets newsletter popups out of your way."],
  ["Hides AI answers", "Removes the AI answer box on supported search engines, so results come first."],
  ["One switch", "Turn it off any time. He takes a nap until you turn it back on."],
];

const Landing = () => (
  <div className="site" data-testid="landing-page">
    <Nav />
    <header className="hero">
      <div className="wrap intro">
        <h1>Ads? He eats them.</h1>
        <p>A free Chrome extension that blocks ads, closes popups and hides AI answers.</p>
        {STORE_URL ? (
          <a className="button" href={STORE_URL} data-testid="hero-cta-install">Add to Chrome</a>
        ) : (
          <p data-testid="hero-coming-soon"><b>Coming soon to the Chrome Web Store.</b></p>
        )}
      </div>
      <Stage />
    </header>
    <section className="band">
      <div className="wrap">
        <h2>What he does</h2>
        <div className="cards">
          {features.map(([title, text]) => (
            <div className="card" key={title}>
              <b>{title}</b>
              {text}
            </div>
          ))}
        </div>
      </div>
    </section>
    <section className="wrap doc">
      <h2>Stays on your computer</h2>
      <p>No account, no analytics, no tracking. The extension keeps your settings and a block count in Chrome.</p>
    </section>
    <Footer />
  </div>
);

export default Landing;
