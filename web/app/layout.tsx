import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "@/styles/globals.css";
import { Providers } from "@/components/resumeradar/providers";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  axes: ["opsz"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono-source",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ResumeRadar — ATS Analyzer & Resume Builder",
  description:
    "Parse PDF/DOCX resumes, run explainable ATS diagnostics, match job descriptions, enhance bullets with AI, and export clean ATS-ready DOCX resumes.",
};

const themeInitScript = `
(function(){
  try {
    var t = localStorage.getItem('boardui:theme');
    if (t === 'dark') document.documentElement.classList.add('dark');
  } catch(e) {}
})();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full bg-background-full text-text-primary">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
