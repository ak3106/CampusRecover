import { Link } from "react-router-dom";
import { ArrowUpRight, CheckCircle2, MapPin } from "lucide-react";
import { assets } from "../config/assets";
import { BrandMark } from "../components/common/BrandMark";

export function AuthLayout({ children }) {
  return (
    <div className="auth-layout">
      <section className="auth-visual flex justify-center">
        <img
          className="auth-visual__bg "
          src={assets.loginBackground}
          alt="Renaissance University campus"
        />
        <div className="auth-visual__veil" />
        <div className="auth-visual__content">
          <BrandMark light />
          <div className="auth-visual__copy">
            <p className="kicker light-kicker">A little help goes a long way</p>
            <h1>
              Lost something on campus?
              <br />
              <em>Let’s bring it back.</em>
            </h1>
            <p>
              A smarter way to report, discover and recover belongings within
              the Renaissance University community.
            </p>
          </div>
          <div className="auth-visual__bottom">
            <span>
              <CheckCircle2 size={15} /> Built for the RU community
            </span>
            <span>
              <MapPin size={15} /> Indore, Madhya Pradesh
            </span>
            <Link to="https://renaissance.ac.in/" target="_blank">
              Visit university website <ArrowUpRight size={14} />
            </Link>
          </div>
        </div>
      </section>
      <section className="auth-panel">
        <div className="auth-panel__mobile-brand">
          <BrandMark />
        </div>
        {children}
        <p className="auth-panel__footer">
          CampusRecover · A Renaissance University student service
        </p>
      </section>
    </div>
  );
}
