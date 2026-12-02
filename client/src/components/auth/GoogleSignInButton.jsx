import React, { useEffect, useRef, useState } from 'react'
import { USE_MOCK_API } from '../../services/apiClient'

const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client'
let gsiScriptPromise = null

function loadGoogleIdentityScript() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window is unavailable'))
  }
  if (window.google?.accounts?.id) {
    return Promise.resolve(window.google)
  }
  if (gsiScriptPromise) {
    return gsiScriptPromise
  }

  gsiScriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${GSI_SCRIPT_SRC}"]`)
    if (existing) {
      existing.addEventListener('load', () => resolve(window.google), { once: true })
      existing.addEventListener('error', () => reject(new Error('Không thể tải Google Identity Services.')), {
        once: true,
      })
      return
    }

    const script = document.createElement('script')
    script.src = GSI_SCRIPT_SRC
    script.async = true
    script.defer = true
    script.onload = () => {
      if (window.google?.accounts?.id) {
        resolve(window.google)
      } else {
        gsiScriptPromise = null
        reject(new Error('Google Identity Services không khả dụng.'))
      }
    }
    script.onerror = () => {
      gsiScriptPromise = null
      reject(new Error('Không thể kết nối đến Google Identity Services.'))
    }
    document.head.appendChild(script)
  })

  return gsiScriptPromise
}

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  )
}

export default function GoogleSignInButton({ onCredential, disabled = false }) {
  const googleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim()
  const containerRef = useRef(null)
  const onCredentialRef = useRef(onCredential)
  const [scriptError, setScriptError] = useState('')

  useEffect(() => {
    onCredentialRef.current = onCredential
  }, [onCredential])

  useEffect(() => {
    if (USE_MOCK_API || !googleClientId) return

    let cancelled = false
    setScriptError('')

    loadGoogleIdentityScript()
      .then((google) => {
        if (cancelled || !containerRef.current) return
        google.accounts.id.initialize({
          client_id: googleClientId,
          callback: (response) => {
            if (response?.credential) {
              onCredentialRef.current?.(response.credential)
            }
          },
        })

        const measuredWidth = Math.floor(containerRef.current.offsetWidth || 360)
        const buttonWidth = Math.min(400, Math.max(240, measuredWidth))

        containerRef.current.innerHTML = ''
        google.accounts.id.renderButton(containerRef.current, {
          theme: 'outline',
          size: 'large',
          shape: 'rectangular',
          text: 'continue_with',
          locale: 'vi',
          width: buttonWidth,
        })
      })
      .catch((err) => {
        if (!cancelled) {
          setScriptError(err.message || 'Không thể tải nút đăng nhập Google.')
        }
      })

    return () => {
      cancelled = true
    }
  }, [googleClientId])

  if (USE_MOCK_API) {
    return (
      <div className="google-btn-wrap">
        <button
          type="button"
          className="google-btn"
          disabled={disabled}
          onClick={() => onCredential?.('mock-google-credential')}
        >
          <GoogleMark />
          <span>Tiếp tục với Google (Demo)</span>
        </button>
      </div>
    )
  }

  if (!googleClientId) {
    return (
      <div className="google-btn-wrap">
        <button type="button" className="google-btn" disabled>
          <GoogleMark />
          <span>Tiếp tục với Google</span>
        </button>
        <p className="text-xs text-muted" style={{ textAlign: 'center' }}>
          Thêm <code className="mono">VITE_GOOGLE_CLIENT_ID</code> vào <code className="mono">client/.env</code> để
          kích hoạt đăng nhập Google.
        </p>
      </div>
    )
  }

  if (scriptError) {
    return (
      <div className="google-btn-wrap">
        <button type="button" className="google-btn" disabled>
          <GoogleMark />
          <span>Tiếp tục với Google</span>
        </button>
        <p className="text-xs text-muted" style={{ textAlign: 'center' }}>
          {scriptError}
        </p>
      </div>
    )
  }

  return (
    <div className="google-btn-wrap">
      <div
        ref={containerRef}
        style={{
          width: '100%',
          display: 'flex',
          justifyContent: 'center',
          pointerEvents: disabled ? 'none' : 'auto',
          opacity: disabled ? 0.6 : 1,
        }}
      />
    </div>
  )
}
