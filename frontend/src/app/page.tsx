import Link from 'next/link';
import { BrandLogo, PublicHeader } from '@/components/BrandHeader';
import { Icon } from '@/components/Icons';

export default function HomePage() {
  return (
    <>
      <PublicHeader active="home" />
      <main>
        <section className="home-hero ch-hero">
          <div className="site-container hero-layout ch-hero__grid">
            <div className="hero-copy ch-hero__copy">
              <h1>
                Connecting hospitals,
                <br />
                <span className="ch-pay">pharmacies &amp; patients.</span>
              </h1>
              <p>
                Share prescriptions, check medicine availability and keep patients updated, all in
                one simple network.
              </p>
              <div className="hero-actions ch-actions">
                <Link className="button button--blue ch-btn ch-btn--primary" href="/register">
                  Get started <span aria-hidden="true">→</span>
                </Link>
                <Link className="button button--outline-light ch-btn ch-btn--ghost" href="/signin">
                  Sign in
                </Link>
              </div>
              <p className="hero-note ch-hero__note">
                One trusted network for better-connected care.
              </p>
            </div>
          </div>
          <div className="hero-bottom-rule" aria-hidden="true" />
        </section>

        <section className="intro-section site-container">
          <div className="intro-symbol" aria-hidden="true">
            ✚
          </div>
          <span className="eyebrow ch-eyebrow">Built around everyday care</span>
          <h2>
            One network. <span className="ch-pay">A clearer path to medicine.</span>
          </h2>
          <p>
            Mazezha makes it easier for hospitals, pharmacies and patients to share prescription
            updates and medicine availability in one place.
          </p>
        </section>

        <section className="service-section ch-section ch-section--wash">
          <div className="site-container">
            <div className="section-heading">
              <span className="eyebrow ch-eyebrow">Made for your role</span>
              <h2>Services for every part of care</h2>
              <p>Each portal keeps the right tools close at hand.</p>
            </div>
            <div className="service-grid ch-grid">
              <article className="service-card ch-card">
                <span className="service-icon ch-card__icon">
                  <Icon name="hospital" />
                </span>
                <h3>Hospital teams</h3>
                <p>
                  Manage affiliated doctors, authorize clinicians to issue digital prescriptions,
                  and monitor prescription activity.
                </p>
                <Link
                  className="button button--blue ch-btn ch-btn--primary service-card__button"
                  href="/register/hospital"
                >
                  Hospital services
                </Link>
              </article>

              <article className="service-card ch-card">
                <span className="service-icon ch-card__icon">
                  <Icon name="pharmacy" />
                </span>
                <h3>Independent pharmacies</h3>
                <p>
                  Keep medicine availability current, verify shared prescriptions and update
                  patients on their orders.
                </p>
                <Link
                  className="button button--blue ch-btn ch-btn--primary service-card__button"
                  href="/register/pharmacy"
                >
                  Pharmacy services
                </Link>
              </article>

              <article className="service-card ch-card">
                <span className="service-icon ch-card__icon">
                  <Icon name="patient" />
                </span>
                <h3>Patients</h3>
                <p>
                  View digital prescriptions, search nearby pharmacies with available stock, and
                  track verification updates.
                </p>
                <Link
                  className="button button--blue ch-btn ch-btn--primary service-card__button"
                  href="/register/patient"
                >
                  Patient services
                </Link>
              </article>
            </div>
          </div>
        </section>

        <section className="process-section site-container" id="how-it-works">
          <div className="process-copy">
            <span className="eyebrow ch-eyebrow">How it works</span>
            <h2>
              A prescription, <span className="ch-pay">shared with confidence.</span>
            </h2>
            <p>
              Keep the steps simple and the updates clear, from the doctor&apos;s desk to the
              pharmacy counter.
            </p>
            <Link className="text-link" href="/register">
              Create your account <span aria-hidden="true">→</span>
            </Link>
          </div>
          <ol className="process-list ch-steps">
            <li>
              <span className="process-number">01</span>
              <div>
                <h3>An authorized doctor issues a prescription</h3>
                <p>Verified clinicians prepare a digital prescription for the patient.</p>
              </div>
            </li>
            <li>
              <span className="process-number">02</span>
              <div>
                <h3>A pharmacy verifies &amp; confirms availability</h3>
                <p>
                  Patients search pharmacies by medicine availability and share their prescription
                  securely.
                </p>
              </div>
            </li>
            <li>
              <span className="process-number">03</span>
              <div>
                <h3>The patient tracks each update</h3>
                <p>
                  Track Pending, Verified, Available, Unavailable, and Completed statuses with
                  WhatsApp notifications.
                </p>
              </div>
            </li>
          </ol>
        </section>

        <section className="benefits-band ch-section--deep">
          <div className="site-container benefits-layout">
            <div>
              <span className="eyebrow eyebrow--light ch-eyebrow">Better connected care</span>
              <h2>
                Less uncertainty <span className="ch-pay">for everyone.</span>
              </h2>
              <p>Clear status updates help each person know what happens next.</p>
            </div>
            <ul className="benefit-list">
              {[
                'Share digital prescriptions securely',
                'Search pharmacies by medicine availability & location',
                'Keep patients informed via in-app & WhatsApp updates'
              ].map(text => (
                <li key={text}>
                  <Icon name="check" />
                  {text}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="whatsapp-intro site-container">
          <div className="whatsapp-symbol" aria-hidden="true">
            ◉
          </div>
          <div>
            <span className="eyebrow ch-eyebrow">Helpful updates on WhatsApp</span>
            <h2>Stay informed, in the way that works for you.</h2>
            <p>
              Choose notification preferences for prescription updates, availability confirmations
              and pickup reminders via WhatsApp Business API integration.
            </p>
          </div>
          <Link className="button button--blue ch-btn ch-btn--primary" href="/register">
            Get started
          </Link>
        </section>
      </main>
      <footer className="site-footer ch-footer">
        <div className="site-container footer-main ch-footer__grid">
          <div className="footer-brand">
            <BrandLogo />
            <p>
              Connecting hospitals, pharmacies and patients through clear, practical healthcare
              tools.
            </p>
            <a href="mailto:zewdetsehay27@gmail.com">zewdetsehay27@gmail.com</a>
          </div>
          <div>
            <h2>Explore</h2>
            <Link href="/#how-it-works">How it works</Link>
            <Link href="/register">Create an account</Link>
            <Link href="/signin">Sign in</Link>
          </div>
          <div>
            <h2>For care teams</h2>
            <Link href="/register/hospital">Hospital registration</Link>
            <Link href="/register/pharmacy">Pharmacy registration</Link>
            <Link href="/register/doctor">Doctor registration</Link>
            <Link href="/register/patient">Patient registration</Link>
          </div>
          <div>
            <h2>Get in touch</h2>
            <a href="mailto:zewdetsehay27@gmail.com">Contact support</a>
            <span>Addis Ababa, Ethiopia</span>
          </div>
        </div>
        <div className="site-container footer-bottom ch-footer__base">
          <span>© 2026 Mazezha Healthcare Network</span>
        </div>
      </footer>
    </>
  );
}
