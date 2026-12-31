export function CampusMark({ size = 40 }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 48 48" fill="none">
    <rect width="48" height="48" rx="15" fill="#25415b" />
    <path d="M31 15.5a12 12 0 1 0 0 17" stroke="white" strokeWidth="4.5" strokeLinecap="round" />
    <circle cx="32.5" cy="15" r="4" fill="#c18db4" />
    <circle cx="32.5" cy="33" r="3" fill="#dac1d0" />
  </svg>
}

export function CampusArt({ className = '' }) {
  return <svg className={className} aria-hidden="true" viewBox="0 0 360 250" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <pattern id="campus-dots" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.3" fill="#dac1d0" opacity=".5" /></pattern>
    </defs>
    <rect x="26" y="12" width="310" height="220" rx="36" fill="url(#campus-dots)" />
    <circle cx="191" cy="122" r="86" fill="#476b96" />
    <circle cx="191" cy="122" r="74" stroke="#dac1d0" strokeWidth="1.5" strokeDasharray="4 6" />
    <ellipse cx="187" cy="133" rx="145" ry="48" transform="rotate(-20 187 133)" stroke="#b7cce5" strokeWidth="2" />
    <g transform="rotate(-9 175 177)" stroke="#0e1b48" strokeWidth="2.5" strokeLinejoin="round">
      <path d="M92 170h154l12 15H104z" fill="#c18db4" />
      <path d="M104 185h154v14H104c-11 0-11-14 0-14z" fill="#F7F2DD" />
      <path d="M112 191h133" stroke="#C8BFA6" strokeWidth="1.5" />
      <path d="M102 154h132l12 14H114z" fill="#82a2cb" />
      <path d="M114 168h132v12H114c-10 0-10-12 0-12z" fill="#F7F2DD" />
      <path d="M122 174h113" stroke="#C8BFA6" strokeWidth="1.5" />
    </g>
    <g transform="rotate(8 207 95)" stroke="#0e1b48" strokeWidth="2.5" strokeLinejoin="round">
      <path d="M157 67c0-9 7-16 16-16h63c9 0 16 7 16 16v34c0 9-7 16-16 16h-30l-19 15 3-15h-17c-9 0-16-7-16-16z" fill="#F9F6EF" />
      <path d="M177 77h54M177 88h39" stroke="#476b96" strokeWidth="3" strokeLinecap="round" />
    </g>
    <g transform="translate(81 72) rotate(-12)" stroke="#0e1b48" strokeWidth="2" strokeLinejoin="round">
      <path d="m0 15 23-12 24 12-24 12z" fill="#c18db4" />
      <path d="M9 20v12c8 7 20 7 29 0V20l-15 7z" fill="#82a2cb" />
      <path d="M46 15v17" stroke="#c18db4" strokeWidth="3" />
    </g>
    <g fill="#c18db4"><path d="m291 44 3 10 10 3-10 3-3 10-3-10-10-3 10-3z" /><path d="m61 144 2 6 6 2-6 2-2 6-2-6-6-2 6-2z" /><circle cx="270" cy="198" r="4" /></g>
    <path d="m113 40 5-7m-13 9-3-7m205 108 7 3m-10 4 5 6" stroke="#b7cce5" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
}
