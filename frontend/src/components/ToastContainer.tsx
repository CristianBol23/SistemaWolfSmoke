import { useEffect, useState } from 'react';
import { toast, type ToastMessage } from '../utils/toast';

export default function ToastContainer() {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    const handleToast = (newToast: ToastMessage) => {
      setToasts(prev => [...prev, newToast]);
      
      // Auto dismiss after 3.5 seconds
      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== newToast.id));
      }, 4000);
    };

    toast.listen(handleToast);
    return () => toast.unlisten(handleToast);
  }, []);

  const removeToast = (id: number) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  return (
    <div className="fixed bottom-4 right-4 z-[9999] flex flex-col gap-2 pointer-events-none">
      {toasts.map(t => {
        const bgColors = {
          success: 'bg-green-500/10 border-green-500/50 text-green-500',
          error: 'bg-red-500/10 border-red-500/50 text-red-500',
          warning: 'bg-yellow-500/10 border-yellow-500/50 text-yellow-500',
          info: 'bg-blue-500/10 border-blue-500/50 text-blue-500'
        };

        const icons = {
          success: '✓',
          error: '✕',
          warning: '⚠',
          info: 'ℹ'
        };

        return (
          <div 
            key={t.id}
            className={`pointer-events-auto flex items-center gap-4 px-6 py-4 rounded-xl border-2 backdrop-blur-md shadow-2xl transition-all animate-in slide-in-from-right-8 fade-in ${bgColors[t.type]}`}
          >
            <div className="text-2xl font-bold">{icons[t.type]}</div>
            <p className="text-base font-semibold">{t.message}</p>
            <button 
              onClick={() => removeToast(t.id)}
              className="ml-4 opacity-50 hover:opacity-100 transition-opacity"
            >
              ✕
            </button>
          </div>
        );
      })}
    </div>
  );
}
