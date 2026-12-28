import * as Print from 'expo-print';
import { Platform } from 'react-native';

export const esc = (v: unknown) => String(v ?? '—').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Ouvre l'impression du téléphone (qui permet aussi d'enregistrer en PDF). `body` : HTML déjà échappé avec esc(). */
export async function printPage(title: string, body: string) {
  if (Platform.OS === 'web') { window.print(); return; }
  await Print.printAsync({
    html: `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${esc(title)}</title><style>
      body{font-family:sans-serif;color:#18202c;margin:32px} h1{color:#1d4e89;font-size:24px;margin:0 0 4px} p{color:#3b4555}
      table{width:100%;border-collapse:collapse;margin-top:18px} td,th{text-align:left;padding:9px 8px;border-bottom:1px solid #e5e9ee;font-size:14px}
      .big{font-size:34px;font-weight:bold;color:#1d4e89;margin:16px 0}</style></head>
      <body><div style="font-weight:bold;color:#1d4e89">NANYA SCHOOL</div>${body}</body></html>`,
  });
}
