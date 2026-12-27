import React from 'react';
import { staticFile } from 'remotion';

/**
 * Loads local Windows-bundled HarmonyOS Sans SC + Noto Sans SC via @font-face
 * from promo/public/fonts/ so Chromium renders razor-sharp Chinese glyphs offline
 * with zero tofu/fallback risk.
 */
export const FontStyles: React.FC = () => {
  const hRegular = staticFile('fonts/HarmonyOS_Sans_SC_Regular.ttf');
  const hBold = staticFile('fonts/HarmonyOS_Sans_SC_Bold.ttf');
  const notoVF = staticFile('fonts/NotoSansSC-VF.ttf');

  const css = `
    @font-face {
      font-family: "HarmonyOS Sans SC";
      src: url("${hRegular}") format("truetype");
      font-weight: 300 500;
      font-style: normal;
      font-display: block;
    }
    @font-face {
      font-family: "HarmonyOS Sans SC";
      src: url("${hBold}") format("truetype");
      font-weight: 600 900;
      font-style: normal;
      font-display: block;
    }
    @font-face {
      font-family: "Noto Sans SC";
      src: url("${notoVF}") format("truetype");
      font-weight: 100 900;
      font-style: normal;
      font-display: block;
    }
    * {
      box-sizing: border-box;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #FBFBFD;
      overflow: hidden;
    }
  `;

  return <style dangerouslySetInnerHTML={{ __html: css }} />;
};
