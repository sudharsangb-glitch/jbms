import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Modal, Pressable, Platform, Image } from 'react-native';
import {
  ShoppingBag,
  BookOpen,
  X
} from 'lucide-react-native';
import { LOGO_DATA_URI } from '../config/logoDataUri';

export default function HeaderDrawer({ isOpen, onClose, activeTab, onSelectTab }) {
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
                  style={{ height: 40, width: 40, borderRadius: 8, objectFit: 'contain' }}
                />
              ) : (
                <Image source={{ uri: LOGO_DATA_URI }} style={{ width: 40, height: 40, borderRadius: 8 }} resizeMode="contain" />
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

          {/* Navigation Links */}
          <View style={styles.navList}>
            {navItems.map((item) => {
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

          {/* Drawer Footer */}
          <View style={styles.drawerFooter}>
            <Text style={styles.footerText}>Sri Sumangali Thanga Maligai © 2026</Text>
            <Text style={styles.footerSub}>Official Brand POS</Text>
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
    width: 270,
    height: '100%',
    backgroundColor: '#00897B',
    borderRightWidth: 1,
    borderRightColor: '#00695C',
    padding: 16,
    paddingTop: 32,
    justify: 'space-between',
    elevation: 10,
    shadowColor: '#0B3C36',
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 10
  },
  drawerHeader: {
    flexDirection: 'row',
    justify: 'space-between',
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
    maxWidth: 140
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
    marginVertical: 14
  },
  navList: {
    flex: 1,
    gap: 8
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: 'transparent'
  },
  navItemActive: {
    backgroundColor: '#FFC107'
  },
  navItemText: {
    color: '#E0F2F1',
    fontWeight: '700',
    fontSize: 14,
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
