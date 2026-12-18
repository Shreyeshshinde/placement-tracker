import { AlertTriangle, RotateCw } from 'lucide-react';

export default function ErrorState({ message = 'Something went wrong', onRetry }) {
  return (
    <div className="state state-error" role="alert">
      <div className="state-icon"><AlertTriangle size={28} /></div>
      <p>{message}</p>
      {onRetry && (
        <button type="button" className="btn" onClick={onRetry}><RotateCw size={16} /> Try again</button>
      )}
    </div>
  );
}
