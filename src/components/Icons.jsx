/**
 * Iconografía propia y ligera: SVG en línea, sin dependencias externas.
 * Todos los iconos son decorativos; el texto del botón aporta el nombre accesible.
 */
const iconPaths = {
  sparkles: (
    <>
      <path
        d="M10.2 2.7c.62 4.72 2.86 6.96 7.58 7.58-4.72.62-6.96 2.86-7.58 7.58-.62-4.72-2.86-6.96-7.58-7.58 4.72-.62 6.96-2.86 7.58-7.58Z"
        fill="currentColor"
        stroke="none"
      />
      <path
        d="M18.4 14.6c.28 2.11 1.29 3.12 3.4 3.4-2.11.28-3.12 1.29-3.4 3.4-.28-2.11-1.29-3.12-3.4-3.4 2.11-.28 3.12-1.29 3.4-3.4Z"
        fill="currentColor"
        stroke="none"
      />
    </>
  ),
  star: (
    <path
      d="m12 2.8 2.8 5.75 6.35.92-4.6 4.48 1.09 6.32L12 17.28l-5.64 2.99 1.09-6.32-4.6-4.48 6.35-.92L12 2.8Z"
      fill="currentColor"
      stroke="none"
    />
  ),
  volume: (
    <>
      <path d="M4 9.5h3L11.5 5.5v13L7 14.5H4z" />
      <path d="M15.5 9a4.3 4.3 0 0 1 0 6" />
      <path d="M18.2 6.5a8 8 0 0 1 0 11" />
    </>
  ),
  volumeOff: (
    <>
      <path d="M4 9.5h3L11.5 5.5v13L7 14.5H4z" />
      <path d="m16 9.5 5 5m0-5-5 5" />
    </>
  ),
  arrowLeft: <path d="M19 12H5m6-6-6 6 6 6" />,
  arrowRight: <path d="M5 12h14m-6-6 6 6-6 6" />,
  arrowUp: <path d="M12 19V5m-6 6 6-6 6 6" />,
  arrowDown: <path d="M12 5v14m6-6-6 6-6-6" />,
  arrowUpRight: <path d="M7 17 17 7M8 7h9v9" />,
  copy: (
    <>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </>
  ),
  pencil: (
    <>
      <path d="m4 20 4.2-1 10.6-10.6a2.4 2.4 0 0 0-3.4-3.4L4.8 15.6 4 20Z" />
      <path d="m14 6 4 4" />
    </>
  ),
  trash: (
    <path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5" />
  ),
  close: <path d="M6 6l12 12M18 6 6 18" />,
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5M12 14.5v2.5" />
    </>
  ),
  check: <path d="m5 12 4.2 4.2L19 6.5" />,
  heart: (
    <path d="M12 20.4S4.5 15.6 4.5 9.7A4.4 4.4 0 0 1 12 7.1a4.4 4.4 0 0 1 7.5 2.6c0 5.9-7.5 10.7-7.5 10.7Z" />
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5m0-8v.3" />
    </>
  ),
  chat: (
    <>
      <path d="M20.5 11.5a8.2 8.2 0 0 1-8.4 8.1 9 9 0 0 1-3.3-.7L4 20.5l1.5-4.4a8 8 0 0 1-1-3.9 8.2 8.2 0 0 1 8.4-8.1 8.2 8.2 0 0 1 7.6 7.4Z" />
      <path d="M8.5 10.3h6.8m-6.8 3.3h4.3" />
    </>
  ),
};

export function Icon({
  name,
  size = 20,
  strokeWidth = 1.8,
  className = '',
}) {
  const content = iconPaths[name];
  if (!content) return null;

  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      focusable="false"
      height={size}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={strokeWidth}
      viewBox="0 0 24 24"
      width={size}
    >
      {content}
    </svg>
  );
}
