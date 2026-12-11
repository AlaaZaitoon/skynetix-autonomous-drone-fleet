export function SkyNetixLogoMark({
  size = 32,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="15"
        fill="#FAF9F5"
        stroke="#DEDAD0"
        strokeWidth="2"
      />
      <circle
        cx="32"
        cy="32"
        r="23"
        stroke="#E4E1D8"
        strokeWidth="1.2"
        strokeDasharray="3 3"
      />
      <line x1="32" y1="6" x2="32" y2="10" stroke="#CFCBBE" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="32" y1="54" x2="32" y2="58" stroke="#CFCBBE" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="6" y1="32" x2="10" y2="32" stroke="#CFCBBE" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="54" y1="32" x2="58" y2="32" stroke="#CFCBBE" strokeWidth="1.5" strokeLinecap="round" />

      {/* X-Frame Carbon Struts */}
      <line x1="17" y1="17" x2="47" y2="47" stroke="#1C2024" strokeWidth="3.2" strokeLinecap="round" />
      <line x1="47" y1="17" x2="17" y2="47" stroke="#1C2024" strokeWidth="3.2" strokeLinecap="round" />

      {/* Four Case-Colored Rotor Pods */}
      <circle cx="16.5" cy="16.5" r="8.5" fill="#E7F2EE" fillOpacity="0.92" stroke="#3A7D6B" strokeWidth="1.5" strokeDasharray="14 5" />
      <circle cx="16.5" cy="16.5" r="3.4" fill="#3A7D6B" />
      <circle cx="16.5" cy="16.5" r="1.2" fill="#FFFFFF" />

      <circle cx="47.5" cy="16.5" r="8.5" fill="#F9F0E1" fillOpacity="0.92" stroke="#C07D28" strokeWidth="1.5" strokeDasharray="14 5" />
      <circle cx="47.5" cy="16.5" r="3.4" fill="#C07D28" />
      <circle cx="47.5" cy="16.5" r="1.2" fill="#FFFFFF" />

      <circle cx="16.5" cy="47.5" r="8.5" fill="#F0ECF6" fillOpacity="0.92" stroke="#6F5891" strokeWidth="1.5" strokeDasharray="14 5" />
      <circle cx="16.5" cy="47.5" r="3.4" fill="#6F5891" />
      <circle cx="16.5" cy="47.5" r="1.2" fill="#FFFFFF" />

      <circle cx="47.5" cy="47.5" r="8.5" fill="#FAECEB" fillOpacity="0.92" stroke="#BE5450" strokeWidth="1.5" strokeDasharray="14 5" />
      <circle cx="47.5" cy="47.5" r="3.4" fill="#BE5450" />
      <circle cx="47.5" cy="47.5" r="1.2" fill="#FFFFFF" />

      {/* Central Directional Avionics Core */}
      <path
        d="M32 18.5 L40 26.5 L40 37.5 L32 45.5 L24 37.5 L24 26.5 Z"
        fill="#1C2024"
        stroke="#FFFFFF"
        strokeWidth="1.4"
      />
      <path
        d="M28.2 32 L32 26.2 L35.8 32"
        stroke="#FAF9F5"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="36.8" r="2.1" fill="#3A7D6B" />
    </svg>
  );
}
