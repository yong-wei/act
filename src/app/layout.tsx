import type { Metadata } from 'next'
import './globals.css'
import { APP_VERSION } from '@/lib/app-version'
import { SessionProvider } from '@/components/providers/session-provider'
import { ThemeProvider } from '@/components/providers/theme-provider'
import { PageFloatingControlsProvider } from '@/components/shared/page-floating-controls'
import { getRenderAuthSession } from '@/lib/render-auth-session'
import { buildThemeInitScript } from '@/lib/theme-config'
import { buildBrowserCompatInitScript } from '@/lib/browser-compatibility'
import { GlobalAIProvider } from '@/components/providers/global-ai-provider'
import { GlobalAIFloatingButton } from '@/components/ai/global-ai-button'
import { GlobalAISidebar } from '@/components/ai/global-ai-sidebar'

export const metadata: Metadata = {
  title: '智控深蓝',
  description: '智控深蓝：基于学科垂类大模型的船舶智控教学平台',
}

export const dynamic = 'force-dynamic'

export default async function RootLayout({
  children,
  textbookModal,
}: {
  children: React.ReactNode
  textbookModal: React.ReactNode
}) {
  const session = await getRenderAuthSession()
  const preconnectStatic = process.env.APP_DOMAIN === 'act.adapt-learn.online'

  return (
    <html lang="zh-CN" data-app-version={APP_VERSION} suppressHydrationWarning>
      <head>
        <meta name="app-version" content={APP_VERSION} />
        {preconnectStatic && (
          <>
            <link rel="preconnect" href="https://static.adapt-learn.online" crossOrigin="anonymous" />
            <link rel="dns-prefetch" href="https://static.adapt-learn.online" />
          </>
        )}
        <script id="theme-init" dangerouslySetInnerHTML={{ __html: buildThemeInitScript() }} />
        <script id="browser-compat-init" dangerouslySetInnerHTML={{ __html: buildBrowserCompatInitScript() }} />
      </head>
      <body>
        <ThemeProvider>
          <SessionProvider session={session}>
            <GlobalAIProvider>
              <PageFloatingControlsProvider>
                {children}
                {textbookModal}
                <GlobalAIFloatingButton />
                <GlobalAISidebar />
              </PageFloatingControlsProvider>
            </GlobalAIProvider>
          </SessionProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
