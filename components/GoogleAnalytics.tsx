'use client'

import { useEffect, useState } from 'react'
import Script from 'next/script'

export default function GoogleAnalytics() {
  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID
  const [consented, setConsented] = useState(false)

  useEffect(() => {
    const syncConsent = () => {
      try {
        setConsented(localStorage.getItem('cookie-consent') === 'accepted')
      } catch {
        setConsented(false)
      }
    }
    syncConsent()
    window.addEventListener('cookie-consent-changed', syncConsent)
    window.addEventListener('storage', syncConsent)
    return () => {
      window.removeEventListener('cookie-consent-changed', syncConsent)
      window.removeEventListener('storage', syncConsent)
    }
  }, [])

  if (!gaId || !consented) return null

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
        strategy="afterInteractive"
      />
      <Script id="google-analytics" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${gaId}');
        `}
      </Script>
    </>
  )
}
