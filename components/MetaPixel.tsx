'use client'

import { useEffect, useState } from 'react'
import Script from 'next/script'

export default function MetaPixel() {
  const pixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID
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

  if (!pixelId || !consented) return null

  return (
    <Script id="meta-pixel" strategy="afterInteractive">
      {`
        !function(f,b,e,v,n,t,s)
        {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
        n.callMethod.apply(n,arguments):n.queue.push(arguments)};
        if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
        n.queue=[];t=b.createElement(e);t.async=!0;
        t.src=v;s=b.getElementsByTagName(e)[0];
        s.parentNode.insertBefore(t,s)}(window, document,'script',
        'https://connect.facebook.net/en_US/fbevents.js');
        fbq('init', '${pixelId}');
        fbq('track', 'PageView');
      `}
    </Script>
  )
}
