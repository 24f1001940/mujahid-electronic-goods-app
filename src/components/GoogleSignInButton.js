'use client';

import { useEffect, useRef, useState } from 'react';

const DEFAULT_GOOGLE_CLIENT_ID =
  '1061463501989-9nh04sr8ipkm4im3e6k1hfvpo7svh8pt.apps.googleusercontent.com';

// Module-level GSI guard prevents re-initializing Google Identity Services
// every time the Customer or Admin modal opens/closes.
let gsiInitializedClientId = '';
let activeGsiHandler = null;

export default function GoogleSignInButton({ onSuccess, onError, text = 'continue_with' }) {
  const btnRef = useRef(null);
  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);
  const [status, setStatus] = useState('');
  const [localError, setLocalError] = useState('');

  onSuccessRef.current = onSuccess;
  onErrorRef.current = onError;

  useEffect(() => {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || DEFAULT_GOOGLE_CLIENT_ID;
    let cancelled = false;

    const handleCredential = async (response) => {
      if (cancelled) return;
      setLocalError('');
      if (!response?.credential) {
        const msg = 'No Google credential received. Please allow popups and try again.';
        setLocalError(msg);
        onErrorRef.current?.(msg);
        return;
      }
      setStatus('Verifying Google account...');
      try {
        const res = await fetch('/api/auth/google', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({ credential: response.credential })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.success) {
          throw new Error(data.message || 'Google sign-in verification failed.');
        }
        setStatus('');
        await onSuccessRef.current?.(data);
      } catch (err) {
        setStatus('');
        const msg = err?.message || 'Google sign-in failed.';
        setLocalError(msg);
        onErrorRef.current?.(msg);
      }
    };

    activeGsiHandler = handleCredential;

    function renderGsiButton() {
      if (cancelled || !btnRef.current || !window.google?.accounts?.id) return;
      try {
        if (gsiInitializedClientId !== clientId) {
          window.google.accounts.id.initialize({
            client_id: clientId,
            ux_mode: 'popup',
            auto_select: false,
            itp_support: true,
            callback: (res) => activeGsiHandler?.(res)
          });
          gsiInitializedClientId = clientId;
        }
        btnRef.current.innerHTML = '';
        window.google.accounts.id.renderButton(btnRef.current, {
          theme: 'outline',
          size: 'large',
          width: 300,
          text,
          shape: 'pill',
          logo_alignment: 'left'
        });
      } catch (err) {
        const msg = err?.message || 'Could not initialize Google Sign-In.';
        setLocalError(msg);
        onErrorRef.current?.(msg);
      }
    }

    if (window.google?.accounts?.id) {
      renderGsiButton();
      return () => {
        cancelled = true;
      };
    }

    let script = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    const onLoad = () => renderGsiButton();
    const onScriptError = () => {
      const msg = 'Blocked from loading Google Sign-In script. Disable ad/popup blocker and retry.';
      setLocalError(msg);
      onErrorRef.current?.(msg);
    };
    if (!script) {
      script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
    script.addEventListener('load', onLoad);
    script.addEventListener('error', onScriptError);
    return () => {
      cancelled = true;
      script.removeEventListener('load', onLoad);
      script.removeEventListener('error', onScriptError);
    };
  }, [text]);

  return (
    <div className="flex flex-col items-center gap-1.5 w-full">
      <div ref={btnRef} className="flex justify-center min-h-[44px] w-full" />
      {status && <p className="text-[11px] font-semibold text-blue-400">{status}</p>}
      {localError && <p className="text-[11px] font-semibold text-rose-400 text-center">{localError}</p>}
    </div>
  );
}
