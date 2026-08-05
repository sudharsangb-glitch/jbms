import React, { useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Modal, Pressable, Platform, Image, ScrollView } from 'react-native';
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
  X,
  ChevronDown,
  ChevronRight,
  LayoutDashboard
} from 'lucide-react-native';
import { LOGO_DATA_URI } from '../config/logoDataUri';

export default function HeaderDrawer({ isOpen, onClose, activeTab, onSelectTab }) {
  // Menu Sections defined according to exact user specification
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

  if (!isOpen) return null;

  return (
    <Modal visible={isOpen} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        {/* Backdrop Press to Close */}
        <Pressable style={styles.backdrop} onPress={onClose} />

        {/* Slide-over Drawer Menu Container */}
        <View style={styles.drawerCard}>
          {/* Drawer Header (with official logo image) */}
          <View style={styles.drawerHeader}>
            <View style={styles.brandRow}>
              {Platform.OS === 'web' ? (
                <img
                  src={LOGO_DATA_URI}
                  alt="Sri Sumangali Logo"
                  className="h-10 w-auto object-contain shrink-0"
                  style={{ height: 38, width: 38, borderRadius: 8, objectFit: 'contain' }}
                />
              ) : (
                <Image source={{ uri: LOGO_DATA_URI }} style={{ width: 38, height: 38, borderRadius: 8 }} resizeMode="contain" />
              )}

              <View style={styles.brandTitleBox}>
                <Text style={styles.brandTitle} numberOfLines={1}>
                  SRI SUMANGALI
                </Text>
                <Text style={styles.brandSub} numberOfLines={1}>
                  Thanga Maligai • POS
                </Text>
              </View>
            </View>

            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <X color="#FFD700" size={18} />
            </TouchableOpacity>
          </View>

          <View style={styles.divider} />

          {/* Navigation Links Accordion / Categorized Menu */}
          <ScrollView style={styles.navList} showsVerticalScrollIndicator={false}>
            {/* Overview / Dashboard link */}
            <TouchableOpacity
              style={[styles.navItem, activeTab === 'dashboard' && styles.navItemActive]}
              onPress={() => {
                onSelectTab('dashboard');
                onClose();
              }}
            >
              <LayoutDashboard color={activeTab === 'dashboard' ? '#0B3C36' : '#FFD700'} size={18} />
              <Text style={[styles.navItemText, activeTab === 'dashboard' && styles.navItemTextActive]}>
                Overview Dashboard
              </Text>
            </TouchableOpacity>

            <View style={{ height: 10 }} />

            {menuSections.map((section) => (
              <View key={section.title} style={styles.sectionContainer}>
                <Text style={styles.sectionHeaderTitle}>{section.title}</Text>
                <View style={styles.sectionItemsGroup}>
                  {section.items.map((item) => {
                    const IconComp = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <TouchableOpacity
                        key={item.id}
                        style={[styles.navItem, isActive && styles.navItemActive]}
                        onPress={() => {
                          onSelectTab(item.id);
                          onClose();
                        }}
                      >
                        <IconComp color={isActive ? '#0B3C36' : '#FFD700'} size={18} />
                        <Text style={[styles.navItemText, isActive && styles.navItemTextActive]}>
                          {item.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ))}
          </ScrollView>

          {/* Drawer Footer */}
          <View style={styles.drawerFooter}>
            <Text style={styles.footerText}>Sri Sumangali Thanga Maligai © 2026</Text>
            <Text style={styles.footerSub}>Software by ApexFlow Technologies</Text>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(11, 60, 54, 0.75)'
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0
  },
  drawerCard: {
    width: 295,
    height: '100%',
    backgroundColor: '#00897B',
    borderRightWidth: 1,
    borderRightColor: '#00695C',
    padding: 16,
    paddingTop: 24,
    justifyContent: 'space-between',
    elevation: 10,
    shadowColor: '#0B3C36',
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 10
  },
  drawerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    gap: 12
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 6,
    gap: 10
  },
  brandTitleBox: {
    marginLeft: 4,
    maxWidth: 150
  },
  brandTitle: {
    color: '#FFD700',
    fontWeight: '900',
    fontSize: 13,
    letterSpacing: 1
  },
  brandSub: {
    color: '#E0F2F1',
    fontSize: 10,
    fontWeight: '600'
  },
  closeBtn: {
    padding: 6,
    backgroundColor: '#00695C',
    borderRadius: 8
  },
  divider: {
    height: 1,
    backgroundColor: '#00695C',
    marginVertical: 12
  },
  navList: {
    flex: 1
  },
  sectionContainer: {
    marginBottom: 14
  },
  sectionHeaderTitle: {
    fontSize: 11,
    fontWeight: '900',
    color: '#FFD700',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 6,
    paddingLeft: 6,
    opacity: 0.95
  },
  sectionItemsGroup: {
    gap: 4
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: 'transparent'
  },
  navItemActive: {
    backgroundColor: '#FFC107'
  },
  navItemText: {
    color: '#E0F2F1',
    fontWeight: '700',
    fontSize: 13,
    marginLeft: 12
  },
  navItemTextActive: {
    color: '#0B3C36',
    fontWeight: '900'
  },
  drawerFooter: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#00695C',
    alignItems: 'center'
  },
  footerText: {
    color: '#FFD700',
    fontSize: 11,
    fontWeight: '600'
  },
  footerSub: {
    color: '#E0F2F1',
    fontSize: 10,
    marginTop: 2
  }
});
