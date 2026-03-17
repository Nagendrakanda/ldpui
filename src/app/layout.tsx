import "../styles/bootstrap.custom.scss";
import "../styles/Thirdparty.css";
import "./globals.css";
import { config } from "@fortawesome/fontawesome-svg-core";
import { ScrollToTop } from "@/utils/scrollToTop";
import ExternalLinkInterceptor from "@/components/ExternalLinkInterceptor";
import PreviewBanner from "@/components/PreviewBanner";

config.autoAddCss = false;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-vh-100 d-flex flex-column">
        <ExternalLinkInterceptor />
        <ScrollToTop />
        <main className="flex-fill page-main">{children}</main>
        <PreviewBanner />
      </body>
    </html>
  );
}
