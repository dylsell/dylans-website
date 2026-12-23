export function Ticket() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 410 280"
      xmlns="http://www.w3.org/2000/svg"
      className="tickets"
    >
      <defs>
        <pattern
          id="lines"
          width="5"
          height="5"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(28)"
        >
          <path d="M.5 0v5" stroke="currentColor" strokeWidth="1.3" />
        </pattern>
        <pattern
          id="dots"
          width="3.9"
          height="3.9"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="1" cy="1" r=".73" fill="currentColor" />
        </pattern>
        <g id="paper">
          <path
            fill="#f8efd9"
            stroke="currentColor"
            strokeWidth=".85"
            d="M7 0H217a5 5 0 0 0 10 0H310q0 7 7 7V125q-7 0-7 7H227a5 5 0 0 0-10 0H7q0-7-7-7V7q7 0 7-7Z"
          />
          <g stroke="currentColor" fill="none">
            <path
              d="M15 7H214V125H15q-1-7-8-7V14q7 0 8-7ZM230 7h72q0 7 8 7V118q-8 0-8 7h-72Z"
              strokeWidth="1.8"
            />
            <path
              d="M17 11H210V121H17q-1-5-6-6V17q5-1 6-6ZM234 11h66q2 5 6 6v98q-4 1-6 6h-66Z"
              strokeWidth=".7"
            />
            <path d="M222 10V123" strokeDasharray="2 2" strokeWidth="1.1" />
          </g>
          <path fill="url(#lines)" d="M13 69l43-22 39 18-16 29H13Z" />
          <g
            stroke="currentColor"
            fill="none"
            strokeWidth="1.65"
            strokeLinejoin="round"
            strokeLinecap="round"
          >
            <path d="M15 74L52 53l38 21v20H15Zm0 10 37-20 37 19M20 72v10m8-15v10m8-14v10m8-15v10m8-15v11m8-6v11m8-6v10m8-5v10m8-6v10M23 92l29-16 30 16" />
            <path d="M51 46V18m-24 42V36m49 24V36" />
            <path
              fill="#efba2c"
              d="M51 18l21 5-21 5ZM27 35l14 4-14 4Zm49 0 14 4-14 4Z"
            />
          </g>
          <g
            fontFamily="ScoreNews,serif"
            fontWeight="650"
            textAnchor="middle"
            fill="currentColor"
          >
            <text x="151" y="38" fontSize="21" letterSpacing="1">
              NEW YORK
            </text>
            <text
              x="151"
              y="70"
              fontSize="30"
              letterSpacing="-1"
              fontStyle="italic"
              fontWeight="500"
            >
              Baseball
            </text>
          </g>
          <g fill="currentColor">
            <path d="M95 46h110v1H95ZM16 96h190v20H16zM238 17h64v22h-64Z" />
            <g fontFamily="monospace" fontWeight="bold" textAnchor="middle">
              <text x="151" y="87" fontSize="10" letterSpacing="2">
                ★ DAY GAME ★
              </text>
              <text
                x="112"
                y="110"
                fill="#fff6e3"
                fontSize="10"
                letterSpacing="2.5"
              >
                GRANDSTAND
              </text>
              <text
                x="270"
                y="32"
                fill="#fff6e3"
                fontSize="11"
                letterSpacing="1.3"
              >
                ADM. 1
              </text>
              <text x="270" y="55" fontSize="10" letterSpacing="1">
                SECTION
              </text>
              <text x="270" y="80" fontSize="24">
                11
              </text>
            </g>
          </g>
        </g>
      </defs>
      <g
        transform="translate(28,99) rotate(-17 155 65)"
        className="under"
        color="#9b432b"
      >
        <use href="#paper" />
        <g fill="currentColor">
          <rect x="240" y="90" width="1.0" height="14" />
          <rect x="243" y="90" width="1.5" height="14" />
          <rect x="246" y="90" width="2.0" height="14" />
          <rect x="249" y="90" width="1.0" height="14" />
          <rect x="252" y="90" width="1.5" height="14" />
          <rect x="255" y="90" width="2.0" height="14" />
          <rect x="258" y="90" width="1.0" height="14" />
          <rect x="261" y="90" width="1.5" height="14" />
          <rect x="264" y="90" width="2.0" height="14" />
          <rect x="267" y="90" width="1.0" height="14" />
          <rect x="270" y="90" width="1.5" height="14" />
          <rect x="273" y="90" width="2.0" height="14" />
          <rect x="276" y="90" width="1.0" height="14" />
          <rect x="279" y="90" width="1.5" height="14" />
          <rect x="282" y="90" width="2.0" height="14" />
          <rect x="285" y="90" width="1.0" height="14" />
          <rect x="288" y="90" width="1.5" height="14" />
          <rect x="291" y="90" width="2.0" height="14" />
          <rect x="294" y="90" width="1.0" height="14" />
          <rect x="297" y="90" width="1.5" height="14" />
          <text
            x="270"
            y="116"
            fontFamily="monospace"
            fontSize="9.5"
            textAnchor="middle"
          >
            № 002814
          </text>
        </g>
      </g>
      <g
        transform="translate(61,58) rotate(9 155 65)"
        className="over"
        color="#00563d"
      >
        <use href="#paper" />
        <g fill="currentColor">
          <rect x="240" y="90" width="1.0" height="14" />
          <rect x="243" y="90" width="1.5" height="14" />
          <rect x="246" y="90" width="2.0" height="14" />
          <rect x="249" y="90" width="1.0" height="14" />
          <rect x="252" y="90" width="1.5" height="14" />
          <rect x="255" y="90" width="2.0" height="14" />
          <rect x="258" y="90" width="1.0" height="14" />
          <rect x="261" y="90" width="1.5" height="14" />
          <rect x="264" y="90" width="2.0" height="14" />
          <rect x="267" y="90" width="1.0" height="14" />
          <rect x="270" y="90" width="1.5" height="14" />
          <rect x="273" y="90" width="2.0" height="14" />
          <rect x="276" y="90" width="1.0" height="14" />
          <rect x="279" y="90" width="1.5" height="14" />
          <rect x="282" y="90" width="2.0" height="14" />
          <rect x="285" y="90" width="1.0" height="14" />
          <rect x="288" y="90" width="1.5" height="14" />
          <rect x="291" y="90" width="2.0" height="14" />
          <rect x="294" y="90" width="1.0" height="14" />
          <rect x="297" y="90" width="1.5" height="14" />
          <text
            x="270"
            y="116"
            fontFamily="monospace"
            fontSize="9.5"
            textAnchor="middle"
          >
            № 002815
          </text>
        </g>
      </g>
    </svg>
  );
}
export function House() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 64 55"
      xmlns="http://www.w3.org/2000/svg"
      className="etch"
    >
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 47 56 47M11 45V24l14-14 14 14v22M5 25 25 5l17 17M25 5l20 4 14 17-20-2M55 26v20M13 26h24M17 30h5v10h-5ZM26 46V31h8v15M43 30h7v10h-7ZM7 46q-5-7 0-8 5 0 4 8M8 38V28M50 14V6h-6v3M42 14l7 8M37 12l9 10M33 9l9 12M47 32v7M20 31v8M8 50l40 1" />
        <circle cx="25" cy="19" r="3" fill="#a54b33" stroke="none" />
      </g>
    </svg>
  );
}
export function Gift() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 64 55"
      xmlns="http://www.w3.org/2000/svg"
      className="etch"
    >
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M10 26l24 4 20-8v19l-20 9-24-5ZM8 19l22-8 26 4-22 9ZM8 19v7l26 4v-6M56 15v7l-22 8v20M15 23l12 2M42 31l10-4m-10 7 10-4m-10 7 10-4m-10 7 10-4M14 42l13 2" />
        <path
          d="M24 47V22L43 13M43 45V21L20 15M31 18c-3-20-26-8 0 0Zm0 0C44-5 50 12 31 18Z"
          stroke="#a54b33"
          strokeWidth="2"
        />
      </g>
    </svg>
  );
}
export function Book() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 64 55"
      xmlns="http://www.w3.org/2000/svg"
      className="etch"
    >
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M8 14 42 7l13 29-34 10L8 14Zm13 32q-1 6 4 5l33-10M9 14q-4 1-3 6l13 29M14 13l13 31m0 2 26-8M20 17l17-4m-16 7 10-2M16 10l22-5M56 37l2 4" />
        <path d="M34 10 39 24l1-5 4 1-5-11Z" stroke="#a54b33" fill="#a54b33" />
      </g>
    </svg>
  );
}
export function Wave() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 64 55"
      xmlns="http://www.w3.org/2000/svg"
      className="etch"
    >
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M5 15l27-7 26 9-26 9ZM5 20l27 10 26-9M5 28l27 10 26-9M5 36l27 10 26-9M5 40l27 10 26-9M32 26v4M32 46v4M8 18l21 8m8-1 17-6" />
        <path d="M23 16l10-3 8 3-10 4Z" stroke="#a54b33" fill="#a54b33" />
      </g>
    </svg>
  );
}
export function Timer() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 64 55"
      xmlns="http://www.w3.org/2000/svg"
      className="etch"
    >
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M27 11v-5h10v5M25 6V3h14v3M43 13l3-4 5 4-3 4M32 17v2m14 12h-3M32 44v-3m-13-10h3M32 31l-6-3m-14-8h-7m5 5H3m9 6H8m6 6H6M48 40q-6 12-19 11" />
        <circle cx="32" cy="31" r="19" />
        <circle cx="32" cy="31" r="15.5" />
        <path d="m32 31 7-10" stroke="#a54b33" strokeWidth="2.3" />
        <circle cx="32" cy="31" r="1.5" fill="#a54b33" stroke="none" />
      </g>
    </svg>
  );
}
export function Field() {
  return (
    <svg className="diamond" viewBox="0 0 438 60" aria-hidden="true">
      <path
        d="M5 22Q219 82 433 22M5 16Q219 73 433 16"
        stroke="#8ca596"
        fill="none"
        strokeWidth="1.3"
      />
      <g transform="translate(219 33) scale(1 .81)">
        <path d="M0 2L-36-34Q0-65 36-34Z" fill="#b7c9a7" stroke="#6b8877" />
        <path d="M0 2l-17-17 17-17 17 17Z" fill="#b46a4c" />
        <path d="M0-4l-11-11 11-11 11 11Z" fill="#e9e3ba" />
        <path d="M0-7l-8-8 8-8 8 8Z" fill="#9eae82" />
        <path
          d="M-17-15h1m15 15h2m15-15h2M0-32h1"
          stroke="white"
          strokeWidth="3"
          strokeLinecap="square"
        />
      </g>
      <g
        fontFamily="ScoreSans, sans-serif"
        fontSize="13"
        fontWeight="600"
        fill="#476052"
        textAnchor="middle"
        letterSpacing="1"
      >
        <text x="113" y="22">
          SECTION 11
        </text>
        <text x="327" y="22">
          ROW A
        </text>
      </g>
    </svg>
  );
}
