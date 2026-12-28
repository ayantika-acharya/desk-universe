interface ToastProps {
  message: string | null;
}

export function Toast({ message }: ToastProps) {
  if (!message) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="glass-hud animate-fade-up pointer-events-none fixed top-20 left-1/2 z-[60] -translate-x-1/2 rounded-full px-4 py-2 text-xs font-semibold text-[var(--ink)]"
    >
      {message}
    </div>
  );
}
