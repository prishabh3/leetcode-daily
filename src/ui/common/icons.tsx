import React from 'react';

/** Minimal 16px stroke icons (no emoji in the UI). */
type IconProps = { size?: number; className?: string; style?: React.CSSProperties };

const make =
  (paths: React.ReactNode) =>
  ({ size = 16, className, style }: IconProps) =>
    (
      <svg
        width={size}
        height={size}
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.4}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        style={{ flexShrink: 0, ...style }}
        aria-hidden="true"
      >
        {paths}
      </svg>
    );

export const IconSettings = make(
  <>
    <circle cx="8" cy="8" r="2" />
    <path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M3.4 12.6l1.1-1.1M11.5 4.5l1.1-1.1" />
  </>
);
export const IconChevronRight = make(<path d="M6 3.5 10.5 8 6 12.5" />);
export const IconRefresh = make(
  <>
    <path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9" />
    <path d="M13.5 2.5v3h-3" />
  </>
);
export const IconCalendar = make(
  <>
    <rect x="2" y="3" width="12" height="11" rx="1.5" />
    <path d="M2 6.5h12M5.5 1.5v3M10.5 1.5v3" />
  </>
);
export const IconList = make(<path d="M5.5 4h8M5.5 8h8M5.5 12h8M2.5 4h.01M2.5 8h.01M2.5 12h.01" />);
export const IconChart = make(<path d="M2.5 13.5h11M4.5 11V7.5M8 11V4M11.5 11V9" />);
export const IconUpload = make(
  <>
    <path d="M8 10.5V2.5M4.5 6 8 2.5 11.5 6" />
    <path d="M2.5 10.5v2a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1v-2" />
  </>
);
export const IconDownload = make(
  <>
    <path d="M8 2.5v8M4.5 7 8 10.5 11.5 7" />
    <path d="M2.5 10.5v2a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1v-2" />
  </>
);
export const IconPlus = make(<path d="M8 3v10M3 8h10" />);
export const IconX = make(<path d="M4 4l8 8M12 4l-8 8" />);
export const IconExternal = make(
  <>
    <path d="M9.5 2.5h4v4M13.5 2.5 7.5 8.5" />
    <path d="M11.5 9.5v3a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3" />
  </>
);
export const IconGitHub = make(
  <path d="M6 13.2c-2.8.9-2.8-1.4-3.9-1.7M9.9 14.5v-2.2c0-.6.1-1-.3-1.4 1.7-.2 3.4-.8 3.4-3.6 0-.8-.3-1.5-.8-2 .1-.4.2-1.1-.1-2 0 0-.6-.2-2 .8a7 7 0 0 0-3.6 0c-1.4-1-2-.8-2-.8-.3.9-.2 1.6-.1 2-.5.5-.8 1.2-.8 2 0 2.8 1.7 3.4 3.4 3.6-.3.3-.4.7-.4 1.3v2.3" />
);
export const IconSearch = make(
  <>
    <circle cx="7" cy="7" r="4.5" />
    <path d="m10.5 10.5 3 3" />
  </>
);
