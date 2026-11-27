/** Added-time emblem drawn as paths to stay crisp at small sizes. */
export default function GameMark({ className = "", monochrome = false }: { className?: string; monochrome?: boolean }) {
  const accent = monochrome ? "currentColor" : "#52FF00";
  return <svg viewBox="0 0 136 88" fill="none" aria-hidden="true" focusable="false" className={className}>
    <g transform="translate(14 0) skewX(-12)" fill="currentColor">
      <path fillRule="evenodd" d="M10 17H43V69H7V56H29V47H10L4 41V23L10 17ZM18 29V36H29V29H18Z" />
      <path fillRule="evenodd" d="M56 17H83L89 23V63L83 69H56L50 63V23L56 17ZM64 30V56H75V30H64Z" />
      <path d="M96 4H107V15H118V26H107V37H96V26H85V15H96V4Z" fill={accent} />
      <path d="M4 76H88L82 84H4V76Z" fill={accent} />
    </g>
  </svg>;
}
