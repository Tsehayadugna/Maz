import Link from 'next/link';
import { CompactFooter, PublicHeader } from '@/components/BrandHeader';
import { Icon } from '@/components/Icons';

export default function RegisterLandingPage() {
  return (
    <>
      <PublicHeader />
      <main className="auth-page">
        <div className="auth-wrap">
          <Link className="back-link button button--quiet ch-btn ch-btn--ghost" href="/">
            ← Back to home
          </Link>
          <span className="eyebrow ch-eyebrow">Join Mazezha</span>
          <h1>Choose your account</h1>
          <p className="auth-lead">
            Select the registration that fits how you use the healthcare network.
          </p>
          <div className="role-cards ch-grid">
            <article className="role-card ch-card">
              <span className="service-icon ch-card__icon">
                <Icon name="hospital" />
              </span>
              <strong>Hospital</strong>
              <span>For hospitals and care teams</span>
              <Link
                className="button button--blue ch-btn ch-btn--primary role-card__button"
                href="/register/hospital"
              >
                Register hospital
              </Link>
            </article>
            <article className="role-card ch-card">
              <span className="service-icon ch-card__icon">
                <Icon name="pharmacy" />
              </span>
              <strong>Pharmacy</strong>
              <span>For pharmacies and pharmacists</span>
              <Link
                className="button button--blue ch-btn ch-btn--primary role-card__button"
                href="/register/pharmacy"
              >
                Register pharmacy
              </Link>
            </article>
            <article className="role-card ch-card">
              <span className="service-icon ch-card__icon">
                <Icon name="patient" />
              </span>
              <strong>Doctor</strong>
              <span>For clinicians creating prescriptions</span>
              <Link
                className="button button--blue ch-btn ch-btn--primary role-card__button"
                href="/register/doctor"
              >
                Register as a doctor
              </Link>
            </article>
            <article className="role-card ch-card">
              <span className="service-icon ch-card__icon">
                <Icon name="patient" />
              </span>
              <strong>Patient</strong>
              <span>For people managing prescriptions</span>
              <Link
                className="button button--blue ch-btn ch-btn--primary role-card__button"
                href="/register/patient"
              >
                Register as a patient
              </Link>
            </article>
          </div>
          <p className="auth-foot">
            Already have an account? <Link href="/signin">Sign in</Link>
          </p>
        </div>
      </main>
      <CompactFooter />
    </>
  );
}
