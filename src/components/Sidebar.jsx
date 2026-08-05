import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Platform, ScrollView } from 'react-native';
import {
  Sliders,
  Tag,
  Hash,
  ShoppingBag,
  Truck,
  Archive,
  Calendar,
  FileCheck,
  PieChart,
  Box,
  BookOpen,
  Users,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard
} from 'lucide-react-native';

export default function Sidebar({ activeTab, onSelectTab, isCollapsed, onToggleCollapse }) {
  const menuSections = [
    {
      title: 'Settings',
      items: [
        { id: 'rates', label: 'Rate setting', icon: Sliders },
        { id: 'categories', label: 'Category setting', icon: Tag },
        { id: 'numbering', label: 'Auto Numbering', icon: Hash }
      ]
    },
    {
      title: 'Transactions',
      items: [
        { id: 'new_invoice', label: 'Sales', icon: ShoppingBag },
        { id: 'purchase', label: 'Purchase', icon: Truck }
      ]
    },
    {
      title: 'Stock',
      items: [
        { id: 'opening_stock', label: 'Opening stock', icon: Archive }
      ]
    },
    {
      title: 'Report',
      items: [
        { id: 'monthly_report', label: 'Monthly report', icon: Calendar },
        { id: 'purchase_report', label: 'Purchase Report', icon: FileCheck },
        { id: 'sales_report', label: 'Sales Report', icon: PieChart },
        { id: 'customer_report', label: 'Customers', icon: Users },
        { id: 'stock_report', label: 'Stock', icon: Box },
        { id: 'daybook', label: 'Day book', icon: BookOpen }
      ]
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

      {/* Nav Links List */}
      <ScrollView style={styles.navList} showsVerticalScrollIndicator={false}>
        {/* Top Overview item */}
        <TouchableOpacity
          accessibilityLabel="Overview"
          {...(Platform.OS === 'web' ? { title: isCollapsed ? 'Overview' : undefined } : {})}
          style={[
            styles.navItem,
            isCollapsed && styles.navItemCollapsed,
            activeTab === 'dashboard' && styles.navItemActive
          ]}
          onPress={() => onSelectTab('dashboard')}
        >
          <LayoutDashboard color={activeTab === 'dashboard' ? '#ffffff' : '#94a3b8'} size={18} />
          {!isCollapsed && (
            <Text style={[styles.navItemText, activeTab === 'dashboard' && styles.navItemTextActive]} numberOfLines={1}>
              Overview
            </Text>
          )}
        </TouchableOpacity>

        {menuSections.map((section) => (
          <View key={section.title} style={styles.sectionContainer}>
            {!isCollapsed && (
              <Text style={styles.sectionHeaderTitle}>{section.title}</Text>
            )}
            <View style={{ gap: 4 }}>
              {section.items.map((item) => {
                const IconComp = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <TouchableOpacity
                    key={item.id}
                    accessibilityLabel={item.label}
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
          </View>
        ))}
      </ScrollView>

      {/* Developer Credits */}
      {!isCollapsed && (
        <View style={{ paddingVertical: 6, alignItems: 'center' }}>
          <Text style={{ color: '#64748b', fontSize: 10, fontWeight: '600' }}>
            Powered by <Text style={{ color: '#f59e0b', fontWeight: '700' }}>ApexFlow Technologies</Text>
          </Text>
        </View>
      )}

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
    justify: 'space-between',
    zIndex: 50
  },
  sidebarExpanded: {
    width: 230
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
    justify: 'center'
  },
  brandBadge: {
    width: 38,
    height: 38,
    backgroundColor: '#d97706',
    borderRadius: 10,
    justifyContent: 'center',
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
    marginVertical: 10
  },
  navList: {
    flex: 1
  },
  sectionContainer: {
    marginTop: 10
  },
  sectionHeaderTitle: {
    color: '#f59e0b',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 4,
    paddingLeft: 6,
    opacity: 0.8
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: 'transparent'
  },
  navItemCollapsed: {
    justify: 'center',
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
    justifyContent: 'center',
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
