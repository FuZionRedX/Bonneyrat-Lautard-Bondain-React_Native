import Feather from '@expo/vector-icons/Feather';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, StyleSheet, Text, View } from 'react-native';

import { heading, type IconName, useThemeColors } from './theme';
import { Radius } from '@/constants/theme';

type SheetTone = 'success' | 'danger' | 'info';

// Bottom-sheet dialog used for confirmations and alerts.
export function Sheet({
  visible,
  onClose,
  icon,
  tone = 'success',
  title,
  message,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  icon: IconName;
  tone?: SheetTone;
  title: string;
  message?: string;
  // Buttons, laid out in a row.
  children?: ReactNode;
}) {
  const colors = useThemeColors();
  const toneColors = {
    success: { bg: colors.primaryLight, fg: colors.primaryText },
    danger: { bg: colors.dangerLight, fg: colors.dangerText },
    info: { bg: colors.cardMuted, fg: colors.primaryText },
  }[tone];
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      {/* Keeps sheets with text inputs above the keyboard (edge-to-edge Android doesn't resize the window). */}
      <KeyboardAvoidingView behavior="padding" style={styles.sheetOverlay}>
        <View style={[styles.sheet, { backgroundColor: colors.cardBackground }]} accessibilityViewIsModal>
          <View style={[styles.sheetHandle, { backgroundColor: colors.border }]} />
          <View style={[styles.sheetIcon, { backgroundColor: toneColors.bg }]}>
            <Feather name={icon} size={28} color={toneColors.fg} />
          </View>
          <Text style={[heading(22), { color: colors.text, textAlign: 'center' }]} accessibilityRole="header">
            {title}
          </Text>
          {message ? <Text style={[styles.sheetMessage, { color: colors.tertiaryText }]}>{message}</Text> : null}
          {children ? <View style={styles.sheetButtons}>{children}</View> : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheetOverlay: { flex: 1, backgroundColor: 'rgba(8,16,12,0.45)', justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 36,
    alignItems: 'center',
    gap: 12,
  },
  sheetHandle: { width: 40, height: 5, borderRadius: 3 },
  sheetIcon: { width: 64, height: 64, borderRadius: Radius.lg, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  sheetMessage: { fontSize: 15, lineHeight: 22, textAlign: 'center' },
  // Wraps, so a child with width '100%' takes a line of its own above the row of buttons.
  sheetButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignSelf: 'stretch', marginTop: 8 },
});
