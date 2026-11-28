import React from 'react';
import { View } from 'react-native';
import { Screen } from '../../components/Screen';
import { Card, Icon, IconTile, Text } from '../../components/ui';
import { navFor } from '../../navigation/nav';
import { useAuth } from '../../store/auth';
import { colors } from '../../theme';
import { ROLE_LABEL } from '../../utils/rbac';

export default function Menu({ navigation }: any) {
  const role = useAuth((s) => s.user?.role);
  const items = navFor(role);
  return (
    <Screen title="Menu" sub={role ? `Signed in as ${ROLE_LABEL[role]}` : undefined}>
      <View style={{ gap: 10 }}>
        {items.map((n) => (
          <Card key={n.screen} onPress={() => navigation.navigate(n.screen)} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <IconTile icon={n.icon} />
            <View style={{ flex: 1 }}>
              <Text variant="body" weight="bold">{n.label}</Text>
              <Text variant="small" tone="muted">{n.desc}</Text>
            </View>
            <Icon name="ChevronRight" size={18} color={colors.slate[400]} />
          </Card>
        ))}
      </View>
    </Screen>
  );
}
