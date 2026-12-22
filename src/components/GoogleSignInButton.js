'use client';

import { useEffect, useRef, useState } from 'react';

const DEFAULT_GOOGLE_CLIENT_ID =
  '1061463501989-9nh04sr8ipkm4im3e6k1hfvpo7svh8pt.apps.googleusercontent.com';

export default function GoogleSignInButton({ onSuccess, onError }) {
  const btnRef = useRef(null);
  const [status, setStatus] = useState('');

  useEffect(() => {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || DEFAULT_GOOGLE_CLIENT_ID;
    let cancelled = false;

    function initButton() {
      if (cancelled || !btnRef.current || !window.google?.accounts?.id) return;
      try {
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: async (response) => {
            if (!response?.credential) {
              onError?.('No Google credential received.');
              return;
            }
            setStatus('Verifying Google account...');
            try {
              const res = await fetch('/api/auth/google', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ credential: response.credential })
              });
              const data = await res.json();
              if (!res.ok || !data.success) {
                throw new Error(data.message || 'Google sign-in verification failed.');
              }
              setStatus('');
              onSuccess?.(data);
            } catch (err) {
              setStatus('');
              onError?.(err.message);
            }
          }
        });
        btnRef.current.innerHTML = '';
        window.google.accounts.id.renderButton(btnRef.current, {
          theme: 'outline',
          size: 'large',
          width: 300,
          text: 'continue_with',
          shape: 'pill'
        });
      } catch (err) {
        onError?.(err.message);
      }
    }

    if (window.google?.accounts?.id) {
      initButton();
      return undefined;
    }

    let script = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (!script) {
      script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
    script.addEventListener('load', initButton);
    return () => {
      cancelled = true;
      script.removeEventListener('load', initButton);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex flex-col items-center gap-1.5 w-full">
      <div ref={btnRef} className="flex justify-center min-h-[42px]" />
      {status && <p className="text-[11px] font-semibold text-blue-400">{status}</p>}
    </div>
  );
}
