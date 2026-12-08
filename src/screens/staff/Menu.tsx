import React from 'react';
import { View } from 'react-native';
import { Screen } from '../../components/Screen';
import { Card, Icon, IconTile, Text } from '../../components/ui';
import { navFor } from '../../navigation/nav';
import { useAuth } from '../../store/auth';
import { useUpgrade } from '../../store/upgrade';
import { colors } from '../../theme';
import { ROLE_LABEL } from '../../utils/rbac';

export default function Menu({ navigation }: any) {
  const role = useAuth((s) => s.user?.role);
  const items = navFor(role);
  const features = useAuth((s) => s.user?.features);
  const showUpgrade = useUpgrade((s) => s.show);
  return (
    <Screen title="Menu" sub={role ? `Signed in as ${ROLE_LABEL[role]}` : undefined}>
      <View style={{ gap: 10 }}>
        {items.map((n) => {
          const locked = !!n.feature && features?.[n.feature] === false; // stays visible; tapping opens the Upgrade sheet instead of navigating
          return (
            <Card key={n.screen} onPress={() => (locked ? showUpgrade(n.feature) : navigation.navigate(n.screen))} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <IconTile icon={n.icon} tone={locked ? 'spark' : 'brand'} />
              <View style={{ flex: 1 }}>
                <Text variant="body" weight="bold">{n.label}</Text>
                <Text variant="small" tone="muted">{locked ? 'Premium · tap to upgrade' : n.desc}</Text>
              </View>
              <Icon name={locked ? 'Lock' : 'ChevronRight'} size={18} color={locked ? colors.spark[600] : colors.slate[400]} />
            </Card>
          );
        })}
      </View>
    </Screen>
  );
}
