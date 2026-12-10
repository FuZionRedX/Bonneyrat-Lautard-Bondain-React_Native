import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { CapsLabel } from './CapsLabel';
import { Card } from './Card';

export function GroupCard({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <View style={styles.group}>
      {title ? <CapsLabel style={styles.groupTitle}>{title}</CapsLabel> : null}
      <Card style={styles.groupCard}>{children}</Card>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { marginHorizontal: 20, marginTop: 20 },
  groupTitle: { marginLeft: 4, marginBottom: 8 },
  groupCard: { paddingVertical: 4, paddingHorizontal: 12 },
});
