export default function Modal({ title, children, onClose, wide = false, screen = false, headerActions = null }) {
  const boxClass = screen
    ? 'flex h-[95vh] w-[95vw] max-w-none flex-col overflow-hidden'
    : `max-h-[90vh] overflow-y-auto ${wide ? 'w-full max-w-3xl' : 'w-full max-w-lg'}`;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/40 p-3">
      <div className={`rounded-lg bg-white p-5 shadow-xl ${boxClass}`}>
        <div className="mb-4 flex shrink-0 items-start justify-between gap-4">
          <h2 className="text-lg font-semibold">{title}</h2>
          <div className="flex items-center gap-2">
            {headerActions}
            <button type="button" onClick={onClose} className="text-slate-500 hover:text-slate-800">
              ✕
            </button>
          </div>
        </div>
        <div className={screen ? 'flex min-h-0 flex-1 flex-col overflow-hidden' : ''}>{children}</div>
      </div>
    </div>
  );
}
