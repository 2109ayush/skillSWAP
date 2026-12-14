import type { Metadata } from "next";
import "@fontsource/fraunces/600.css";
import "@fontsource/fraunces/700.css";
import "@fontsource/plus-jakarta-sans/400.css";
import "@fontsource/plus-jakarta-sans/500.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/600.css";
import "./globals.css";
import { ThemeProvider } from "@/context/ThemeContext";
import { SkillSwapProvider } from "@/context/SkillSwapContext";
import { Header } from "@/components/Header";
import { MobileNav } from "@/components/MobileNav";
import { ToastViewport } from "@/components/ToastViewport";

export const metadata: Metadata = {
  title: {
    default: "SkillSwap — Peer Skill Exchange & Time-Credit Platform",
    template: "%s | SkillSwap",
  },
  description:
    "Teach what you know, learn what you need, and trade time credits honestly with zero login required.",
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('skillswap-theme');
    var dark = saved === 'dark' || (!saved && window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (dark) document.documentElement.classList.add('dark');
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="antialiased">
        <ThemeProvider>
          <SkillSwapProvider>
            <div className="flex min-h-screen flex-col pb-16 md:pb-0">
              <Header />
              <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
                {children}
              </main>
            </div>
            <MobileNav />
            <ToastViewport />
          </SkillSwapProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
