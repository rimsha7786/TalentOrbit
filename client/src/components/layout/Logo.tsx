// TalentOrbit logo: a person-circle with an orbit ring around it.
export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <ellipse cx="20" cy="20" rx="18" ry="8" transform="rotate(-25 20 20)" stroke="#38BDF8" strokeWidth="2.5" />
      <circle cx="20" cy="20" r="9" fill="#635BDB" />
      <circle cx="20" cy="17.5" r="3" fill="#fff" />
      <path d="M14.5 25c.8-2.6 3-4 5.5-4s4.7 1.4 5.5 4" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      <circle cx="35" cy="11" r="2.6" fill="#38BDF8" />
    </svg>
  );
}

export function LogoWithName({ light = false }: { light?: boolean }) {
  return (
    <span className={`logo ${light ? "logo-light" : ""}`}>
      <Logo />
      <span className="logo-text">
        Talent<span className="logo-accent">Orbit</span>
      </span>
    </span>
  );
}
