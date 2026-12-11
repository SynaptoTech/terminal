import type React from "react"
const P = { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

export const IconGear = () => (
  <svg {...P}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>
)
export const IconPlus = () => <svg {...P}><path d="M12 5v14M5 12h14" /></svg>
export const IconEdit = () => <svg {...P} width={14} height={14}><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></svg>
export const IconTrash = () => <svg {...P} width={14} height={14}><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" /></svg>
export const IconSearch = () => <svg {...P} width={14} height={14}><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></svg>
export const IconFolder = () => <svg {...P} width={14} height={14}><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /></svg>
export const IconFolderPlus = () => <svg {...P} width={15} height={15}><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><path d="M12 11v5M9.5 13.5h5" /></svg>

const L = { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
const PROTO: Record<string, React.ReactElement> = {
  local: <><rect x="2" y="4" width="20" height="14" rx="2" /><path d="m6 9 3 2.5L6 14M11 14h5M8 21h8" /></>,
  ssh: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="m7 10 3 2-3 2M12 15h4" /></>,
  telnet: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M7 9h10M7 13h6" /></>,
  ftp: <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
  ftps: <><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><rect x="9.5" y="12" width="5" height="4" rx=".8" /><path d="M10.5 12v-1.2a1.5 1.5 0 0 1 3 0V12" /></>,
  vnc: <><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" /></>,
  mosh: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="m7 10 3 2-3 2M12 15h4M15 8c1 1 2 1 3 0" /></>,
  serial: <><path d="M6 3v6M10 3v6M14 3v6M18 3v6" /><rect x="4" y="9" width="16" height="7" rx="2" /><path d="M12 16v5" /></>,
  rdp: <><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4M3 10h18M12 4v12" /></>
}
export const ProtoIcon = ({ p, size = 16 }: { p?: string; size?: number }) => (
  <svg {...L} width={size} height={size} className="picon">{PROTO[p ?? 'ssh'] ?? PROTO.ssh}</svg>
)
export const IconKey = () => <svg {...L}><circle cx="8" cy="15" r="4" /><path d="m11 12 9-9M17 6l3 3M15 8l2 2" /></svg>
export const IconLock = () => <svg {...L}><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
export const IconShield = () => <svg {...L}><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z" /></svg>
export const IconEye = ({ off }: { off?: boolean }) => (
  <svg {...L}>{off ? <><path d="M3 3l18 18" /><path d="M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 9 6 9 6a17 17 0 0 1-3.2 3.7M6.6 6.6C4.3 8.1 3 12 3 12s4 6 9 6a8.8 8.8 0 0 0 4.4-1.2" /></> : <><path d="M3 12s4-6 9-6 9 6 9 6-4 6-9 6-9-6-9-6z" /><circle cx="12" cy="12" r="2.5" /></>}</svg>
)
export const IconChevronDown = () => <svg {...L} width={12} height={12}><path d="m6 9 6 6 6-6" /></svg>
export const IconSidebar = () => <svg {...L}><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M9 4v16" /></svg>
export const IconPin = ({ off }: { off?: boolean }) => (
  <svg {...L}>
    <path d="M9 4h6l-1 6 3 3v2H7v-2l3-3z" />
    <path d="M12 15v6" />
    {off && <path d="M4 4l16 16" />}
  </svg>
)
export const IconSplit = ({ dir }: { dir: 'row' | 'col' }) => (
  <svg {...L}><rect x="3" y="4" width="18" height="16" rx="2" />{dir === 'row' ? <path d="M12 4v16" /> : <path d="M3 12h18" />}</svg>
)
export const IconSnippet = () => <svg {...L}><path d="m8 7-5 5 5 5M16 7l5 5-5 5M13 5l-2 14" /></svg>
export const IconBroadcast = () => <svg {...L}><circle cx="12" cy="12" r="2" /><path d="M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8" /></svg>
export const IconRecord = ({ on }: { on?: boolean }) => <svg {...L}><circle cx="12" cy="12" r="8" />{on ? <circle cx="12" cy="12" r="4" fill="#f7768e" stroke="none" /> : <circle cx="12" cy="12" r="3.5" />}</svg>
