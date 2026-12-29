/*
 * The pictures of the four error pages, from Foundations → "Controls · Error
 * pages (ticket 16)". The paths are the frame's own, as FigCraft writes them
 * out, in the theme's colours. Pictures only.
 */

function Picture({ children }: { children: React.ReactNode }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 320 214"
      width={320}
      height={214}
      fill="none"
      className="pointer-events-none max-w-full shrink-0"
    >
      {children}
    </svg>
  )
}

/** A sheet with a dashed trail that leads off it, the brush set down beside it. */
export function PageNotFoundIllustration() {
  return (
    <Picture>
      <path
        transform="matrix(0.997564 0.0697565 -0.0697565 0.997564 54.231 27.202)"
        d="M2 0L122 0C123.105 0 124 0.895 124 2L124 2L124 154C124 155.105 123.105 156 122 156L122 156L2 156C0.895 156 0 155.105 0 154L0 154L0 2C0 0.895 0.895 0 2 0L2 0Z"
        className="fill-hairline/70"
      />
      <path
        transform="matrix(0.997564 0.0697565 -0.0697565 0.997564 49.592 21.865)"
        d="M2 0L122 0C123.105 0 124 0.895 124 2L124 2L124 154C124 155.105 123.105 156 122 156L122 156L2 156C0.895 156 0 155.105 0 154L0 154L0 2C0 0.895 0.895 0 2 0L2 0Z"
        className="fill-paper-raised"
      />
      <path
        transform="matrix(0.997564 0.0697565 -0.0697565 0.997564 49.592 21.865)"
        d="M0.75 2C0.75 1.31 1.31 0.75 2 0.75L122 0.75C122.69 0.75 123.25 1.31 123.25 2L123.25 154C123.25 154.69 122.69 155.25 122 155.25L2 155.25C1.31 155.25 0.75 154.69 0.75 154Z"
        className="stroke-ink-2"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        transform="matrix(1 0 0 1 92 61.996)"
        d="M0 69.004C20 30.004 50 98.004 80 56.004C110 14.004 140 -9.996 200 4.004"
        className="stroke-ink-2"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="5.103 5.103"
        strokeDashoffset="2.552"
      />
      <path
        transform="matrix(1 0 0 1 88.5 127.5)"
        d="M7 3.5C7 5.433 5.433 7 3.5 7C1.567 7 0 5.433 0 3.5C0 1.567 1.567 0 3.5 0C5.433 0 7 1.567 7 3.5Z"
        className="fill-ink-2"
      />
      <path
        transform="matrix(0.819152 -0.573576 0.573576 0.819152 216.076 195.323)"
        d="M3.6 0L70.8 0C72.788 0 74.4 1.612 74.4 3.6L74.4 3.6L74.4 3.6C74.4 5.588 72.788 7.2 70.8 7.2L70.8 7.2L3.6 7.2C1.612 7.2 0 5.588 0 3.6L0 3.6L0 3.6C0 1.612 1.612 0 3.6 0L3.6 0Z"
        className="fill-hairline/70"
      />
      <path
        transform="matrix(0.819152 -0.573576 0.573576 0.819152 211.062 194.439)"
        d="M3.6 0L70.8 0C72.788 0 74.4 1.612 74.4 3.6L74.4 3.6L74.4 3.6C74.4 5.588 72.788 7.2 70.8 7.2L70.8 7.2L3.6 7.2C1.612 7.2 0 5.588 0 3.6L0 3.6L0 3.6C0 1.612 1.612 0 3.6 0L3.6 0Z"
        className="fill-hairline"
      />
      <path
        transform="matrix(0.819152 -0.573576 0.573576 0.819152 211.062 194.439)"
        d="M3.6 0L70.8 0C72.788 0 74.4 1.612 74.4 3.6L74.4 3.6L74.4 3.6C74.4 5.588 72.788 7.2 70.8 7.2L70.8 7.2L3.6 7.2C1.612 7.2 0 5.588 0 3.6L0 3.6L0 3.6C0 1.612 1.612 0 3.6 0L3.6 0Z"
        className="stroke-ink-2"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        transform="matrix(0.819152 -0.573576 0.573576 0.819152 271.663 151.273)"
        d="M1.8 0L9 0C9.994 0 10.8 0.806 10.8 1.8L10.8 1.8L10.8 6.6C10.8 7.594 9.994 8.4 9 8.4L9 8.4L1.8 8.4C0.806 8.4 0 7.594 0 6.6L0 6.6L0 1.8C0 0.806 0.806 0 1.8 0L1.8 0Z"
        className="fill-ink-2"
      />
      <path
        transform="matrix(1 0 0 1 280.716 132)"
        d="M0 13.373C8.434 6.589 18.795 2.557 25.794 0C20.997 5.703 13.665 14.06 4.405 19.665L0 13.373Z"
        className="fill-ink-2"
      />
      <path
        transform="matrix(0.819152 -0.573576 0.573576 0.819152 206 198.716)"
        d="M6 3C6 4.657 4.657 6 3 6C1.343 6 0 4.657 0 3C0 1.343 1.343 0 3 0C4.657 0 6 1.343 6 3Z"
        className="stroke-ink-2"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        transform="matrix(1 0 0 1 232 150)"
        d="M3.74 1.87C3.74 2.903 2.903 3.74 1.87 3.74C0.837 3.74 0 2.903 0 1.87C0 0.837 0.837 0 1.87 0C2.903 0 3.74 0.837 3.74 1.87Z"
        className="fill-hairline"
      />
      <path
        transform="matrix(1 0 0 1 225 161)"
        d="M2.4 1.2C2.4 1.863 1.863 2.4 1.2 2.4C0.537 2.4 0 1.863 0 1.2C0 0.537 0.537 0 1.2 0C1.863 0 2.4 0.537 2.4 1.2Z"
        className="fill-hairline"
      />
    </Picture>
  )
}

/** The sheet torn in two, the brush set down beside it. */
export function ServerErrorIllustration() {
  return (
    <Picture>
      <path
        transform="matrix(0.997564 -0.0697565 0.0697565 0.997564 39.977 41.166)"
        d="M0 0L62 0L55 20L67 41L53 66L65 92L51 118L60 156L0 156L0 0Z"
        className="fill-hairline/70"
      />
      <path
        transform="matrix(0.997564 -0.0697565 0.0697565 0.997564 34.641 36.527)"
        d="M0 0L62 0L55 20L67 41L53 66L65 92L51 118L60 156L0 156L0 0Z"
        className="fill-paper-raised"
      />
      <path
        transform="matrix(0.997564 -0.0697565 0.0697565 0.997564 34.641 36.527)"
        d="M0 0L62 0L55 20L67 41L53 66L65 92L51 118L60 156L0 156L0 0Z"
        className="stroke-ink-2"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        transform="matrix(0.996195 0.0871557 -0.0871557 0.996195 123.84 29.338)"
        d="M11 0L73 0L73 156L9 156L0 118L14 92L2 66L16 41L4 20L11 0Z"
        className="fill-hairline/70"
      />
      <path
        transform="matrix(0.996195 0.0871557 -0.0871557 0.996195 123.84 29.338)"
        d="M11 0L73 0L73 156L9 156L0 118L14 92L2 66L16 41L4 20L11 0Z"
        className="fill-paper-raised"
      />
      <path
        transform="matrix(0.996195 0.0871557 -0.0871557 0.996195 123.84 29.338)"
        d="M11 0L73 0L73 156L9 156L0 118L14 92L2 66L16 41L4 20L11 0Z"
        className="stroke-ink-2"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        transform="matrix(1 0 0 1 132 52)"
        d="M3.5 1.75C3.5 2.716 2.716 3.5 1.75 3.5C0.784 3.5 0 2.716 0 1.75C0 0.784 0.784 0 1.75 0C2.716 0 3.5 0.784 3.5 1.75Z"
        className="fill-hairline"
      />
      <path
        transform="matrix(1 0 0 1 128 176)"
        d="M2.5 1.25C2.5 1.94 1.94 2.5 1.25 2.5C0.56 2.5 0 1.94 0 1.25C0 0.56 0.56 0 1.25 0C1.94 0 2.5 0.56 2.5 1.25Z"
        className="fill-hairline"
      />
      <path
        transform="matrix(0.819152 -0.573576 0.573576 0.819152 216.076 195.323)"
        d="M3.6 0L70.8 0C72.788 0 74.4 1.612 74.4 3.6L74.4 3.6L74.4 3.6C74.4 5.588 72.788 7.2 70.8 7.2L70.8 7.2L3.6 7.2C1.612 7.2 0 5.588 0 3.6L0 3.6L0 3.6C0 1.612 1.612 0 3.6 0L3.6 0Z"
        className="fill-hairline/70"
      />
      <path
        transform="matrix(0.819152 -0.573576 0.573576 0.819152 211.062 194.439)"
        d="M3.6 0L70.8 0C72.788 0 74.4 1.612 74.4 3.6L74.4 3.6L74.4 3.6C74.4 5.588 72.788 7.2 70.8 7.2L70.8 7.2L3.6 7.2C1.612 7.2 0 5.588 0 3.6L0 3.6L0 3.6C0 1.612 1.612 0 3.6 0L3.6 0Z"
        className="fill-hairline"
      />
      <path
        transform="matrix(0.819152 -0.573576 0.573576 0.819152 211.062 194.439)"
        d="M3.6 0L70.8 0C72.788 0 74.4 1.612 74.4 3.6L74.4 3.6L74.4 3.6C74.4 5.588 72.788 7.2 70.8 7.2L70.8 7.2L3.6 7.2C1.612 7.2 0 5.588 0 3.6L0 3.6L0 3.6C0 1.612 1.612 0 3.6 0L3.6 0Z"
        className="stroke-ink-2"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        transform="matrix(0.819152 -0.573576 0.573576 0.819152 271.663 151.273)"
        d="M1.8 0L9 0C9.994 0 10.8 0.806 10.8 1.8L10.8 1.8L10.8 6.6C10.8 7.594 9.994 8.4 9 8.4L9 8.4L1.8 8.4C0.806 8.4 0 7.594 0 6.6L0 6.6L0 1.8C0 0.806 0.806 0 1.8 0L1.8 0Z"
        className="fill-ink-2"
      />
      <path
        transform="matrix(1 0 0 1 280.716 132)"
        d="M0 13.373C8.434 6.589 18.795 2.557 25.794 0C20.997 5.703 13.665 14.06 4.405 19.665L0 13.373Z"
        className="fill-ink-2"
      />
      <path
        transform="matrix(0.819152 -0.573576 0.573576 0.819152 206 198.716)"
        d="M6 3C6 4.657 4.657 6 3 6C1.343 6 0 4.657 0 3C0 1.343 1.343 0 3 0C4.657 0 6 1.343 6 3Z"
        className="stroke-ink-2"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        transform="matrix(1 0 0 1 232 150)"
        d="M3.74 1.87C3.74 2.903 2.903 3.74 1.87 3.74C0.837 3.74 0 2.903 0 1.87C0 0.837 0.837 0 1.87 0C2.903 0 3.74 0.837 3.74 1.87Z"
        className="fill-hairline"
      />
      <path
        transform="matrix(1 0 0 1 225 161)"
        d="M2.4 1.2C2.4 1.863 1.863 2.4 1.2 2.4C0.537 2.4 0 1.863 0 1.2C0 0.537 0.537 0 1.2 0C1.863 0 2.4 0.537 2.4 1.2Z"
        className="fill-hairline"
      />
    </Picture>
  )
}

/** An empty frame on its cord, the wall label beside it. */
export function LinkUnavailableIllustration() {
  return (
    <Picture>
      <path
        transform="matrix(1 0 0 1 115 14)"
        d="M6 3C6 4.657 4.657 6 3 6C1.343 6 0 4.657 0 3C0 1.343 1.343 0 3 0C4.657 0 6 1.343 6 3Z"
        className="fill-ink-2"
      />
      <path
        transform="matrix(1 0 0 1 60 17)"
        d="M0 41L58 0L116 41"
        className="stroke-ink-2"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        transform="matrix(1 0 0 1 53 61)"
        d="M2 0L138 0C139.105 0 140 0.895 140 2L140 2L140 110C140 111.105 139.105 112 138 112L138 112L2 112C0.895 112 0 111.105 0 110L0 110L0 2C0 0.895 0.895 0 2 0L2 0Z"
        className="fill-hairline/70"
      />
      <path
        transform="matrix(1 0 0 1 48 56)"
        d="M2 0L138 0C139.105 0 140 0.895 140 2L140 2L140 110C140 111.105 139.105 112 138 112L138 112L2 112C0.895 112 0 111.105 0 110L0 110L0 2C0 0.895 0.895 0 2 0L2 0Z"
        className="fill-paper-raised"
      />
      <path
        transform="matrix(1 0 0 1 48 56)"
        d="M0.75 2C0.75 1.31 1.31 0.75 2 0.75L138 0.75C138.69 0.75 139.25 1.31 139.25 2L139.25 110C139.25 110.69 138.69 111.25 138 111.25L2 111.25C1.31 111.25 0.75 110.69 0.75 110Z"
        className="stroke-ink-2"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        transform="matrix(1 0 0 1 64 72)"
        d="M0 1C0 0.448 0.448 0 1 0L1 0L6 0L6 1.5L1.5 1.5L1.5 3.713L0 3.713L0 1ZM11 1.5L11 0L16 0L16 1.5L11 1.5ZM21 1.5L21 0L26 0L26 1.5L21 1.5ZM31 1.5L31 0L36 0L36 1.5L31 1.5ZM41 1.5L41 0L46 0L46 1.5L41 1.5ZM51 1.5L51 0L56 0L56 1.5L51 1.5ZM61 1.5L61 0L66 0L66 1.5L61 1.5ZM71 1.5L71 0L76 0L76 1.5L71 1.5ZM81 1.5L81 0L86 0L86 1.5L81 1.5ZM91 1.5L91 0L96 0L96 1.5L91 1.5ZM101 1.5L101 0L106 0L106 1.5L101 1.5ZM106.5 8.429L106.5 3.429L108 3.429L108 8.429L106.5 8.429ZM0 13.713L0 8.713L1.5 8.713L1.5 13.713L0 13.713ZM106.5 18.429L106.5 13.429L108 13.429L108 18.429L106.5 18.429ZM0 23.713L0 18.713L1.5 18.713L1.5 23.713L0 23.713ZM106.5 28.429L106.5 23.429L108 23.429L108 28.429L106.5 28.429ZM0 33.713L0 28.713L1.5 28.713L1.5 33.713L0 33.713ZM106.5 38.429L106.5 33.429L108 33.429L108 38.429L106.5 38.429ZM0 43.713L0 38.713L1.5 38.713L1.5 43.713L0 43.713ZM106.5 48.429L106.5 43.429L108 43.429L108 48.429L106.5 48.429ZM0 53.713L0 48.713L1.5 48.713L1.5 53.713L0 53.713ZM106.5 58.429L106.5 53.429L108 53.429L108 58.429L106.5 58.429ZM0 63.713L0 58.713L1.5 58.713L1.5 63.713L0 63.713ZM106.5 68.429L106.5 63.429L108 63.429L108 68.429L106.5 68.429ZM0 73.713L0 68.713L1.5 68.713L1.5 73.713L0 73.713ZM106.5 78.429L106.5 73.429L108 73.429L108 78.429L106.5 78.429ZM1.41 78.713C1.319 78.584 1.169 78.5 1 78.5L4.142 78.5L4.142 80L1 80C0.448 80 0 79.552 0 79L0 78.713L1.41 78.713ZM9.142 80L9.142 78.5L14.142 78.5L14.142 80L9.142 80ZM19.142 80L19.142 78.5L24.142 78.5L24.142 80L19.142 80ZM29.142 80L29.142 78.5L34.142 78.5L34.142 80L29.142 80ZM39.142 80L39.142 78.5L44.142 78.5L44.142 80L39.142 80ZM49.142 80L49.142 78.5L54.142 78.5L54.142 80L49.142 80ZM59.142 80L59.142 78.5L64.142 78.5L64.142 80L59.142 80ZM69.142 80L69.142 78.5L74.142 78.5L74.142 80L69.142 80ZM79.142 80L79.142 78.5L84.142 78.5L84.142 80L79.142 80ZM89.142 80L89.142 78.5L94.142 78.5L94.142 80L89.142 80ZM99.142 80L99.142 78.5L104.142 78.5L104.142 80L99.142 80Z"
        className="fill-ink-2"
      />
      <path
        transform="matrix(1 0 0 1 215 133)"
        d="M2 0L54 0C55.105 0 56 0.895 56 2L56 2L56 38C56 39.105 55.105 40 54 40L54 40L2 40C0.895 40 0 39.105 0 38L0 38L0 2C0 0.895 0.895 0 2 0L2 0Z"
        className="fill-hairline/70"
      />
      <path
        transform="matrix(1 0 0 1 210 128)"
        d="M2 0L54 0C55.105 0 56 0.895 56 2L56 2L56 38C56 39.105 55.105 40 54 40L54 40L2 40C0.895 40 0 39.105 0 38L0 38L0 2C0 0.895 0.895 0 2 0L2 0Z"
        className="fill-paper-raised"
      />
      <path
        transform="matrix(1 0 0 1 210 128)"
        d="M0.75 2C0.75 1.31 1.31 0.75 2 0.75L54 0.75C54.69 0.75 55.25 1.31 55.25 2L55.25 38C55.25 38.69 54.69 39.25 54 39.25L2 39.25C1.31 39.25 0.75 38.69 0.75 38Z"
        className="stroke-ink-2"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        transform="matrix(1 0 0 1 218 137)"
        d="M0 0L12 0L12 2L0 2Z"
        className="fill-vermilion"
      />
      <path
        transform="matrix(1 0 0 1 218 145)"
        d="M2 0L34 0C35.105 0 36 0.895 36 2L36 2L36 2C36 3.105 35.105 4 34 4L34 4L2 4C0.895 4 0 3.105 0 2L0 2L0 2C0 0.895 0.895 0 2 0L2 0Z"
        className="fill-hairline"
      />
      <path
        transform="matrix(1 0 0 1 218 154)"
        d="M2 0L24 0C25.105 0 26 0.895 26 2L26 2L26 2C26 3.105 25.105 4 24 4L24 4L2 4C0.895 4 0 3.105 0 2L0 2L0 2C0 0.895 0.895 0 2 0L2 0Z"
        className="fill-hairline"
      />
    </Picture>
  )
}

/** Library cards with one place empty. */
export function DocumentMissingIllustration() {
  return (
    <Picture>
      <path
        transform="matrix(1 0 0 1 78 33)"
        d="M3 0L77 0C78.657 0 80 1.343 80 3L80 3L80 57C80 58.657 78.657 60 77 60L77 60L3 60C1.343 60 0 58.657 0 57L0 57L0 3C0 1.343 1.343 0 3 0L3 0Z"
        className="fill-hairline/70"
      />
      <path
        transform="matrix(1 0 0 1 73 28)"
        d="M3 0L77 0C78.657 0 80 1.343 80 3L80 3L80 57C80 58.657 78.657 60 77 60L77 60L3 60C1.343 60 0 58.657 0 57L0 57L0 3C0 1.343 1.343 0 3 0L3 0Z"
        className="fill-paper-raised"
      />
      <path
        transform="matrix(1 0 0 1 73 28)"
        d="M0.75 3C0.75 1.757 1.757 0.75 3 0.75L77 0.75C78.243 0.75 79.25 1.757 79.25 3L79.25 57C79.25 58.243 78.243 59.25 77 59.25L3 59.25C1.757 59.25 0.75 58.243 0.75 57Z"
        className="stroke-ink-2"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        transform="matrix(1 0 0 1 87 50)"
        d="M0 18L16 4L30 14L50 0"
        className="stroke-hairline"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        transform="matrix(1 0 0 1 73 96)"
        d="M2 0L42 0C43.105 0 44 0.895 44 2L44 2L44 2C44 3.105 43.105 4 42 4L42 4L2 4C0.895 4 0 3.105 0 2L0 2L0 2C0 0.895 0.895 0 2 0L2 0Z"
        className="fill-hairline"
      />
      <path
        transform="matrix(1 0 0 1 172 33)"
        d="M3 0L77 0C78.657 0 80 1.343 80 3L80 3L80 57C80 58.657 78.657 60 77 60L77 60L3 60C1.343 60 0 58.657 0 57L0 57L0 3C0 1.343 1.343 0 3 0L3 0Z"
        className="fill-hairline/70"
      />
      <path
        transform="matrix(1 0 0 1 167 28)"
        d="M3 0L77 0C78.657 0 80 1.343 80 3L80 3L80 57C80 58.657 78.657 60 77 60L77 60L3 60C1.343 60 0 58.657 0 57L0 57L0 3C0 1.343 1.343 0 3 0L3 0Z"
        className="fill-paper-raised"
      />
      <path
        transform="matrix(1 0 0 1 167 28)"
        d="M0.75 3C0.75 1.757 1.757 0.75 3 0.75L77 0.75C78.243 0.75 79.25 1.757 79.25 3L79.25 57C79.25 58.243 78.243 59.25 77 59.25L3 59.25C1.757 59.25 0.75 58.243 0.75 57Z"
        className="stroke-ink-2"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        transform="matrix(1 0 0 1 181 56)"
        d="M0 8L18 2L34 12L52 0"
        className="stroke-hairline"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        transform="matrix(1 0 0 1 167 96)"
        d="M2 0L42 0C43.105 0 44 0.895 44 2L44 2L44 2C44 3.105 43.105 4 42 4L42 4L2 4C0.895 4 0 3.105 0 2L0 2L0 2C0 0.895 0.895 0 2 0L2 0Z"
        className="fill-hairline"
      />
      <path
        transform="matrix(1 0 0 1 78 119)"
        d="M3 0L77 0C78.657 0 80 1.343 80 3L80 3L80 57C80 58.657 78.657 60 77 60L77 60L3 60C1.343 60 0 58.657 0 57L0 57L0 3C0 1.343 1.343 0 3 0L3 0Z"
        className="fill-hairline/70"
      />
      <path
        transform="matrix(1 0 0 1 73 114)"
        d="M3 0L77 0C78.657 0 80 1.343 80 3L80 3L80 57C80 58.657 78.657 60 77 60L77 60L3 60C1.343 60 0 58.657 0 57L0 57L0 3C0 1.343 1.343 0 3 0L3 0Z"
        className="fill-paper-raised"
      />
      <path
        transform="matrix(1 0 0 1 73 114)"
        d="M0.75 3C0.75 1.757 1.757 0.75 3 0.75L77 0.75C78.243 0.75 79.25 1.757 79.25 3L79.25 57C79.25 58.243 78.243 59.25 77 59.25L3 59.25C1.757 59.25 0.75 58.243 0.75 57Z"
        className="stroke-ink-2"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        transform="matrix(1 0 0 1 87 138)"
        d="M0 6L14 18L32 0L52 10"
        className="stroke-hairline"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        transform="matrix(1 0 0 1 73 182)"
        d="M2 0L42 0C43.105 0 44 0.895 44 2L44 2L44 2C44 3.105 43.105 4 42 4L42 4L2 4C0.895 4 0 3.105 0 2L0 2L0 2C0 0.895 0.895 0 2 0L2 0Z"
        className="fill-hairline"
      />
      <path
        transform="matrix(1 0 0 1 167 114)"
        d="M0 3C0 1.343 1.343 0 3 0L3 0L8 0L8 1.5L3 1.5L3 1.5C3 1.5 3 1.5 3 1.5C2.172 1.5 1.5 2.172 1.5 3L1.5 3.139L0 3.139L0 3ZM13 1.5L13 0L18 0L18 1.5L13 1.5ZM23 1.5L23 0L28 0L28 1.5L23 1.5ZM33 1.5L33 0L38 0L38 1.5L33 1.5ZM43 1.5L43 0L48 0L48 1.5L43 1.5ZM53 1.5L53 0L58 0L58 1.5L53 1.5ZM63 1.5L63 0L68 0L68 1.5L63 1.5ZM73 1.5L73 0L77 0C77.344 0 77.674 0.058 77.982 0.164L77.491 1.582C77.341 1.53 77.177 1.5 77 1.5L73 1.5ZM78.5 9.287L78.5 4.287L80 4.287L80 9.287L78.5 9.287ZM0 13.139L0 8.139L1.5 8.139L1.5 13.139L0 13.139ZM78.5 19.287L78.5 14.287L80 14.287L80 19.287L78.5 19.287ZM0 23.139L0 18.139L1.5 18.139L1.5 23.139L0 23.139ZM78.5 29.287L78.5 24.287L80 24.287L80 29.287L78.5 29.287ZM0 33.139L0 28.139L1.5 28.139L1.5 33.139L0 33.139ZM78.5 39.287L78.5 34.287L80 34.287L80 39.287L78.5 39.287ZM0 43.139L0 38.139L1.5 38.139L1.5 43.139L0 43.139ZM78.5 49.287L78.5 44.287L80 44.287L80 49.287L78.5 49.287ZM0 53.139L0 48.139L1.5 48.139L1.5 53.139L0 53.139ZM78.5 57L78.5 54.287L80 54.287L80 57C80 57.803 79.684 58.533 79.17 59.072L79.17 59.072L78.085 58.036C78.333 57.776 78.5 57.418 78.5 57ZM0.213 58.112L1.606 57.556C1.82 58.092 2.35 58.5 3 58.5L4.426 58.5L4.426 60L3 60C1.736 60 0.655 59.218 0.213 58.112ZM9.426 60L9.426 58.5L14.426 58.5L14.426 60L9.426 60ZM19.426 60L19.426 58.5L24.426 58.5L24.426 60L19.426 60ZM29.426 60L29.426 58.5L34.426 58.5L34.426 60L29.426 60ZM39.426 60L39.426 58.5L44.426 58.5L44.426 60L39.426 60ZM49.426 60L49.426 58.5L54.426 58.5L54.426 60L49.426 60ZM59.426 60L59.426 58.5L64.426 58.5L64.426 60L59.426 60ZM69.426 60L69.426 58.5L74.426 58.5L74.426 60L69.426 60Z"
        className="fill-ink-2"
      />
    </Picture>
  )
}
