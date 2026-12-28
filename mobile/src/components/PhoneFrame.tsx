import type { ReactNode } from 'react';
import { Platform, useWindowDimensions, View } from 'react-native';
import { C } from '../theme';

/**
 * Dans un navigateur d'ordinateur, l'application garde la largeur d'un téléphone,
 * centrée sur toute la hauteur de la page. Sur un téléphone (ou une fenêtre étroite), elle prend tout l'écran.
 */
const PHONE_W = 430;

export function PhoneFrame({ children }: { children: ReactNode }) {
  const { width } = useWindowDimensions();
  if (Platform.OS !== 'web' || width <= PHONE_W) return <>{children}</>;
  return (
    <View style={{ flex: 1, alignItems: 'center', backgroundColor: C.border }}>
      <View style={{ flex: 1, width: PHONE_W, backgroundColor: C.shell }}>{children}</View>
    </View>
  );
}
