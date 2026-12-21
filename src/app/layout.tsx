import "@fontsource-variable/outfit";
import "@fontsource-variable/geist";
import "@fontsource-variable/inter";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/sora";
import "@fontsource-variable/plus-jakarta-sans";
import "./globals.css";
import { cookies } from "next/headers";
import { currentUser } from "@/lib/auth";
import { scheduled, themeCSS, presets, migrateTheme } from "@/lib/theme";
export const metadata = {
  title: "LifeOS · Your day",
  robots: { index: false, follow: false },
};
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const u = await currentUser();
  const cached = (await cookies()).get("lifeos-theme")?.value;
  const theme =
    u?.theme ||
    (cached === "light"
      ? presets[2]
      : cached === "auto"
        ? presets[5]
        : migrateTheme(cached));
  return (
    <html lang="en" data-motion={theme.motion.level}>
      <head>
        <style id="theme-vars">{themeCSS(u?scheduled(theme,u.timezone):theme)}</style>
      </head>
      <body className="user-theme" data-calm={u?.preferences.calm}><Material/>{children}</body>
    </html>
  );
}

import "./finish.css";
import "./kit.css";
import Material from "@/components/Material";
import "./material.css";
import "./site.css";
