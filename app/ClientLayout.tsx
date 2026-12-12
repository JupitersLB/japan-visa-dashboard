'use client'

import React, { ReactNode, useEffect } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { clearAppBadge, PwaProvider } from './_components/pwa'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 60 * 24 * 30, // 30 days
      retry: 1,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    },
  },
})

export const ClientLayout = ({ children }: { children: ReactNode }) => {
  useEffect(() => {
    void clearAppBadge()

    const handleFocus = () => {
      void clearAppBadge()
    }
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void clearAppBadge()
      }
    }

    window.addEventListener('focus', handleFocus)
    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => {
      window.removeEventListener('focus', handleFocus)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [])

  return (
    <QueryClientProvider client={queryClient}>
      <PwaProvider>{children}</PwaProvider>
      {process.env.NODE_ENV === 'development' && <ReactQueryDevtools />}
    </QueryClientProvider>
  )
}
