import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { assets } from "../../config/assets";

export function BrandMark({ light = false, compact = false }) {
  const [broken, setBroken] = useState(false);
  return (
    <div
      className={`brand-mark ${light ? "brand-mark--light" : ""} ${compact ? "brand-mark--compact" : ""}`}
    >
      {!broken ? (
        <img
          src={light ? assets.universityLogoWhite : assets.universityLogo}
          alt="Renaissance University"
          onError={() => setBroken(true)}
        />
      ) : (
        <span className="brand-fallback">
          <ShieldCheck size={compact ? 18 : 22} /> RU
        </span>
      )}
      {!compact && (
        <span className="brand-mark__name">
          <strong>CampusRecover</strong>
          <small>Renaissance University</small>
        </span>
      )}
    </div>
  );
}
