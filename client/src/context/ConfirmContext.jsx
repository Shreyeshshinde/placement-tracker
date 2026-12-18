import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertTriangle } from 'lucide-react';

const ConfirmContext = createContext(null);

// useConfirm() returns confirm({ title, message, confirmLabel }) -> Promise<boolean>.
export function ConfirmProvider({ children }) {
  const [dialog, setDialog] = useState(null);
  const cancelRef = useRef(null);

  const confirm = useCallback((opts) => new Promise((resolve) => setDialog({ ...opts, resolve })), []);

  const close = useCallback((result) => {
    setDialog((d) => { d?.resolve(result); return null; });
  }, []);

  useEffect(() => {
    if (!dialog) return undefined;
    cancelRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') close(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [dialog, close]);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {dialog && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) close(false); }}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-msg">
            <div className="modal-icon"><AlertTriangle size={22} /></div>
            <h3 id="confirm-title">{dialog.title || 'Are you sure?'}</h3>
            {dialog.message && <p id="confirm-msg" className="muted">{dialog.message}</p>}
            <div className="modal-actions">
              <button ref={cancelRef} type="button" className="btn" onClick={() => close(false)}>Cancel</button>
              <button type="button" className="btn btn-danger-solid" onClick={() => close(true)}>
                {dialog.confirmLabel || 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm must be used inside ConfirmProvider');
  return ctx;
}
