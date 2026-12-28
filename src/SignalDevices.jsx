export default function SignalDevices() {
  return <svg className="signal-devices" width="0" height="0" aria-hidden="true">
    <defs>
      <linearGradient id="signal-metal" x2="0.2" y2="1">
        <stop stopColor="#385678"/><stop offset="1" stopColor="#192e49"/>
      </linearGradient>
      <linearGradient id="signal-screen" x2=".8" y2="1">
        <stop stopColor="#154660"/><stop offset="1" stopColor="#0b1c33"/>
      </linearGradient>
      <symbol id="signal-port" viewBox="0 0 64 54">
        <path d="M5 24 13 11H51L59 24V40L55 44H9L5 40Z" fill="#081629" stroke="currentColor" strokeWidth="1.5"/>
        <path d="M6 24 13.5 12H50.5L58 24Z" fill="url(#signal-metal)"/>
        <rect x="5" y="23.5" width="54" height="17" rx="3" fill="#13293f" stroke="currentColor" strokeWidth="1.4"/>
        <path d="M12 30h7v5h-7zM23 30h7v5h-7zM34 30h7v5h-7z" fill="#071325" stroke="currentColor" strokeWidth="1.2"/>
        <path d="M47 31h6M47 35h6" stroke="currentColor" strokeWidth="1.8"/>
        <path d="M23 16h16l-3-2M41 19H25l3 2" fill="none" stroke="#b3d2e7" strokeWidth="1.3"/>
      </symbol>
      <symbol id="signal-client" viewBox="0 0 88 74">
        <path d="M14 9H74Q78 9 78 13V54H10V13Q10 9 14 9Z" fill="#0b1725" stroke="currentColor" strokeWidth="1.6"/>
        <rect x="14" y="13" width="60" height="37" rx="1" fill="url(#signal-screen)"/>
        <g stroke="currentColor" strokeWidth="2" fill="none"><path d="m22 22 5 4-5 4m9-1h9M22 37h21M22 41h31"/><path d="M47 37h9" opacity=".4"/></g>
        <path d="M10 54H78L86 63V65L83 67H5L2 65V63Z" fill="#152941" stroke="currentColor" strokeWidth="1.5"/>
        <path d="M12 55H76L82 62H6Z" fill="url(#signal-metal)"/><path d="M15 57h58M12 59h64" stroke="#090f20" strokeDasharray="3 1"/>
        <path d="M2 63H86M37 65H51" stroke="currentColor"/>
      </symbol>
      <symbol id="signal-rack" viewBox="0 0 76 90">
        <path d="M8 16 21 5H66V74L54 84H8Z" fill="#17283c" stroke="currentColor" strokeWidth="1.5"/>
        <path d="M8 16 21 5H66L54 16Z" fill="url(#signal-metal)" stroke="currentColor"/>
        <path d="M54 16 66 5V74L54 84Z" fill="#0c1a2a" stroke="currentColor"/>
        <path d="M59 21v49M62 18v49" stroke="#35506b" strokeDasharray="3 2"/>
        <g stroke="currentColor" strokeWidth="1.2" fill="#15283d"><rect x="12" y="21" width="38" height="16" rx="2"/><rect x="12" y="42" width="38" height="16" rx="2"/><rect x="12" y="63" width="38" height="16" rx="2"/></g>
        <path d="M16 27h19M16 31h19M16 48h19M16 52h19M16 69h19M16 73h19" stroke="#6b819a" strokeDasharray="2 2"/>
        <path d="M40 29h6M40 50h6M40 71h6" stroke="currentColor" strokeWidth="3"/>
      </symbol>
      <symbol id="signal-amplifier" viewBox="0 0 64 54">
        <path d="M3 15 13 5H46L61 19V35L46 49H13L3 39Z" fill="#10243a" stroke="currentColor" strokeWidth="2"/>
        <path d="M8 17 16 9H44L56 21V33L44 45H16L8 37Z" fill="currentColor" fillOpacity=".1" stroke="currentColor" strokeOpacity=".4"/>
        <path d="M11 30v-6m6 11V19m27-1 8 9-8 9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
      </symbol>
      <symbol id="signal-gate" viewBox="0 0 64 54">
        <path d="M6 14 15 5H49L58 14V40L49 49H15L6 40Z" fill="#142339" stroke="currentColor" strokeWidth="1.6"/>
        <path d="M11 18h42M11 36h42M17 11h30M17 43h30" fill="none" stroke="currentColor" strokeWidth="2.8" strokeDasharray="9 3" opacity=".58"/>
      </symbol>
    </defs>
  </svg>;
}
