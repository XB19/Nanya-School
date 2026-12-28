import { lexer, type Token, type Tokens } from 'marked';
import { memo, useMemo, type ReactNode } from 'react';
import { Linking, Text, View } from 'react-native';
import { C, F } from '../theme';
import { LessonImage } from './LessonImage';

/** Cours en Markdown, avec la même présentation que sur le site. */
export const Markdown = memo(function Markdown({ children, color = C.text2, size = 15.5 }: { children: string; color?: string; size?: number }) {
  const tokens = useMemo(() => lexer(children, { gfm: false }), [children]);
  return <View style={{ gap: 12 }}>{blocks(tokens, { fontFamily: F.regular, fontSize: size, lineHeight: size * 1.65, color })}</View>;
});

interface Style { fontFamily: string; fontSize: number; lineHeight: number; color: string }
const HEAD = [0, 22, 19, 16.5, 15.5, 15, 15];
const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: '\u00a0', '#39': "'" };
const plain = (t: string) => t.replace(/&(amp|lt|gt|quot|nbsp|#39);/g, (_, e: string) => ENTITIES[e]).replace(/ *\n */g, ' ');

function inline(tokens: Token[] | undefined, st: Style): ReactNode {
  return tokens?.map((t, i) => {
    switch (t.type) {
      case 'strong': return <Text key={i} style={{ fontFamily: F.bold, color: C.text }}>{inline(t.tokens, st)}</Text>;
      case 'em': return <Text key={i} style={{ fontFamily: F.italic }}>{inline(t.tokens, st)}</Text>;
      case 'codespan': return <Text key={i} style={{ backgroundColor: C.soft, color: C.text }}>{plain(t.text)}</Text>;
      case 'br': return '\n';
      case 'link': return <Text key={i} style={{ color: C.primary, textDecorationLine: 'underline' }} onPress={() => { if (/^https?:/.test(t.href)) Linking.openURL(t.href).catch(() => {}); }}>{inline(t.tokens, st)}</Text>;
      default: return 'tokens' in t && t.tokens ? <Text key={i}>{inline(t.tokens, st)}</Text> : plain(t.type === 'escape' ? t.text : t.raw);
    }
  });
}

/** Un paragraphe peut contenir une image : elle passe sur sa propre ligne. */
function paragraph(tokens: Token[] | undefined, st: Style, key: number): ReactNode[] {
  const out: ReactNode[] = [];
  let run: Token[] = [];
  const end = () => {
    if (run.some((t) => t.raw.trim())) out.push(<Text key={`${key}-t${out.length}`} selectable style={st}>{inline(run, st)}</Text>);
    run = [];
  };
  tokens?.forEach((t) => {
    if (t.type !== 'image') { run.push(t); return; }
    end();
    out.push(<LessonImage key={`${key}-i${out.length}`} src={t.href} alt={t.text} />);
  });
  end();
  return out;
}

function blocks(tokens: Token[], st: Style): ReactNode {
  return tokens.map((t, i) => {
    switch (t.type) {
      case 'space': case 'def': return null;
      case 'heading': {
        const size = HEAD[t.depth];
        return <Text key={i} accessibilityRole="header" style={{ fontFamily: F.bold, fontSize: size, lineHeight: size * 1.35, color: C.text, marginTop: i ? 10 : 0 }}>{inline(t.tokens, st)}</Text>;
      }
      case 'blockquote':
        return <View key={i} style={{ borderLeftWidth: 4, borderLeftColor: C.cyan, backgroundColor: C.cyan50, borderRadius: 10, paddingVertical: 12, paddingHorizontal: 14, gap: 8 }}>{blocks(t.tokens ?? [], st)}</View>;
      case 'list': {
        const l = t as Tokens.List;
        return (
          <View key={i} style={{ gap: 7 }}>
            {l.items.map((item, n) => (
              <View key={n} style={{ flexDirection: 'row', gap: 8 }}>
                <Text style={[st, { minWidth: l.ordered ? 22 : 12, color: C.primary, fontFamily: F.bold }]}>{l.ordered ? `${Number(l.start || 1) + n}.` : '•'}</Text>
                <View style={{ flex: 1, gap: 7 }}>{blocks(item.tokens, st)}</View>
              </View>
            ))}
          </View>
        );
      }
      case 'code': return <Text key={i} selectable style={[st, { backgroundColor: C.soft, borderRadius: 10, padding: 12, color: C.text }]}>{t.text}</Text>;
      case 'hr': return <View key={i} style={{ height: 1, backgroundColor: C.border }} />;
      default: return 'tokens' in t && t.tokens ? paragraph(t.tokens, st, i) : <Text key={i} selectable style={st}>{plain(t.raw)}</Text>;
    }
  });
}
