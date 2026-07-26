import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Platform } from 'react-native';
import {
  ShoppingBag,
  BookOpen,
  ChevronLeft,
  ChevronRight
} from 'lucide-react-native';

export default function Sidebar({ activeTab, onSelectTab, isCollapsed, onToggleCollapse }) {
  const navItems = [
    {
      id: 'billing',
      label: 'New Billing POS',
      icon: ShoppingBag
    },
    {
      id: 'daybook',
      label: 'Day Book',
      icon: BookOpen
    }
  ];

  // Web transition style for smooth width sliding
  const webTransitionStyle = Platform.OS === 'web' ? { transition: 'all 0.2s ease-in-out' } : {};

  return (
    <View
      style={[
        styles.sidebar,
        isCollapsed ? styles.sidebarCollapsed : styles.sidebarExpanded,
        webTransitionStyle
      ]}
    >
      {/* Brand Header */}
      <View style={[styles.brandHeader, isCollapsed && styles.brandHeaderCollapsed]}>
        <View style={styles.brandBadge}>
          <Text style={styles.brandBadgeText}>SJ</Text>
        </View>

        {!isCollapsed && (
          <View style={styles.brandTitleBox}>
            <Text style={styles.brandTitle} numberOfLines={1}>
              SRI SUMANGALI
            </Text>
            <Text style={styles.brandSub}>Sales POS</Text>
          </View>
        )}
      </View>

      <View style={styles.divider} />

      {/* Nav Links */}
      <View style={styles.navList}>
        {navItems.map((item) => {
          const IconComp = item.icon;
          const isActive = activeTab === item.id;
          return (
            <TouchableOpacity
              key={item.id}
              accessibilityLabel={item.label}
              // Web native tooltip on hover when collapsed
              {...(Platform.OS === 'web' ? { title: isCollapsed ? item.label : undefined } : {})}
              style={[
                styles.navItem,
                isCollapsed && styles.navItemCollapsed,
                isActive && styles.navItemActive
              ]}
              onPress={() => onSelectTab(item.id)}
            >
              <IconComp color={isActive ? '#ffffff' : '#94a3b8'} size={18} />
              {!isCollapsed && (
                <Text style={[styles.navItemText, isActive && styles.navItemTextActive]} numberOfLines={1}>
                  {item.label}
                </Text>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Bottom Collapse Toggle */}
      <TouchableOpacity
        style={[styles.collapseToggle, isCollapsed && styles.collapseToggleCollapsed]}
        onPress={onToggleCollapse}
        {...(Platform.OS === 'web' ? { title: isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar' } : {})}
      >
        {isCollapsed ? (
          <ChevronRight color="#f59e0b" size={18} />
        ) : (
          <View style={styles.collapseFullRow}>
            <ChevronLeft color="#f59e0b" size={18} />
            <Text style={styles.collapseText}>Collapse Sidebar</Text>
          </View>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  sidebar: {
    height: '100%',
    maxHeight: '100vh',
    backgroundColor: '#0a0f1d',
    borderRightWidth: 1,
    borderRightColor: '#1e293b',
    paddingVertical: 14,
    paddingHorizontal: 12,
    flexDirection: 'column',
    justifyContent: 'space-between',
    zIndex: 50
  },
  sidebarExpanded: {
    width: 220
  },
  sidebarCollapsed: {
    width: 64,
    paddingHorizontal: 8
  },
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4
  },
  brandHeaderCollapsed: {
    justifyContent: 'center'
  },
  brandBadge: {
    width: 38,
    height: 38,
    backgroundColor: '#d97706',
    borderRadius: 10,
    justify: 'center',
    alignItems: 'center'
  },
  brandBadgeText: {
    color: '#ffffff',
    fontWeight: '900',
    fontSize: 16
  },
  brandTitleBox: {
    marginLeft: 10,
    flex: 1
  },
  brandTitle: {
    color: '#f59e0b',
    fontWeight: '900',
    fontSize: 13
  },
  brandSub: {
    color: '#94a3b8',
    fontSize: 10,
    fontWeight: '600'
  },
  divider: {
    height: 1,
    backgroundColor: '#1e293b',
    marginVertical: 12
  },
  navList: {
    flex: 1,
    gap: 6
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: 'transparent'
  },
  navItemCollapsed: {
    justifyContent: 'center',
    paddingHorizontal: 0
  },
  navItemActive: {
    backgroundColor: '#d97706'
  },
  navItemText: {
    color: '#94a3b8',
    fontWeight: '700',
    fontSize: 13,
    marginLeft: 10
  },
  navItemTextActive: {
    color: '#ffffff'
  },
  collapseToggle: {
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 10,
    backgroundColor: '#1e293b',
    alignItems: 'center',
    justify: 'center',
    marginTop: 10
  },
  collapseToggleCollapsed: {
    paddingHorizontal: 0
  },
  collapseFullRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  collapseText: {
    color: '#f59e0b',
    fontWeight: 'bold',
    fontSize: 11
  }
});
