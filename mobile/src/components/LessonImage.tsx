import { Maximize2, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';
import { absolute, loadSvg, ratioOf } from '../lib/svg';
import { C } from '../theme';
import { Loader, T } from './ui';

/** Schéma d'une leçon ; toucher l'image pour l'agrandir. */
export function LessonImage({ src, alt }: { src: string; alt: string }) {
  const svg = /\.svg($|\?)/i.test(src);
  const [xml, setXml] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [ratio, setRatio] = useState(1.6);
  const [width, setWidth] = useState(0);
  const [open, setOpen] = useState(false);
  const win = useWindowDimensions();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    let live = true;
    setFailed(false); setXml(null);
    if (svg) loadSvg(src).then((x) => { if (live) { setRatio(ratioOf(x)); setXml(x); } }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [src, svg]);

  if (failed) {
    return (
      <View style={{ backgroundColor: C.soft, borderRadius: 14, padding: 16 }}>
        <T v="small">Schéma non chargé (pas de connexion){alt ? ` : ${alt}` : ''}</T>
      </View>
    );
  }
  const picture = (w: number) => (svg
    ? xml && <SvgXml xml={xml} width={w} height={w / ratio} />
    : <Image source={{ uri: absolute(src) }} style={{ width: w, height: w / ratio }} resizeMode="contain" onError={() => setFailed(true)}
        onLoad={(e) => { const p = e.nativeEvent?.source; if (p?.width && p?.height) setRatio(p.width / p.height); }} />);
  // Agrandi : au moins deux fois la largeur de l'écran, ou toute la hauteur pour un dessin étroit.
  const big = Math.max(win.width * 2, (win.height - 160) * Math.min(ratio, 1));

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <Pressable onPress={() => setOpen(true)} accessibilityRole="imagebutton" accessibilityLabel={`${alt || 'Schéma'}. Toucher pour agrandir`}
        style={{ backgroundColor: C.panel, borderWidth: 1, borderColor: C.border, borderRadius: 14, overflow: 'hidden', minHeight: 60 }}>
        {width > 0 && (svg && !xml ? <Loader /> : picture(width - 2))}
        <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, paddingVertical: 6, backgroundColor: C.soft }}>
          <Maximize2 size={13} color={C.primary} /><T v="tiny" color={C.primary}>Toucher pour agrandir</T>
        </View>
      </Pressable>
      <Modal visible={open} animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={{ flex: 1, backgroundColor: '#fff', paddingTop: insets.top, paddingBottom: insets.bottom }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', padding: 12, gap: 10 }}>
            <T v="small" style={{ flex: 1 }} numberOfLines={2}>{alt || 'Schéma'}</T>
            <Pressable onPress={() => setOpen(false)} hitSlop={12} accessibilityRole="button" accessibilityLabel="Fermer"><X size={24} color={C.primary} /></Pressable>
          </View>
          <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}>
            <ScrollView horizontal>{picture(big)}</ScrollView>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}
