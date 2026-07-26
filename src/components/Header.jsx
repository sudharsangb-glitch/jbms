import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Platform, Image } from 'react-native';
import { Menu, RotateCcw } from 'lucide-react-native';
import { LOGO_DATA_URI } from '../config/logoDataUri';

export default function Header({ onOpenDrawer, onResetAll }) {
  return (
    <View
      style={styles.container}
      {...(Platform.OS === 'web' ? { className: 'flex items-center justify-between w-full px-3 py-2.5 bg-[#00897B] text-white shadow-md' } : {})}
    >
      {/* LEFT GROUP: Hamburger + Logo */}
      <View
        style={styles.leftGroup}
        {...(Platform.OS === 'web' ? { className: 'flex items-center gap-2 shrink-0' } : {})}
      >
        <TouchableOpacity
          style={styles.hamburgerBtn}
          onPress={onOpenDrawer}
          {...(Platform.OS === 'web' ? { className: 'p-2 rounded-lg bg-teal-800/50 text-amber-300 hover:bg-teal-800 transition-all' } : {})}
        >
          <Menu color="#FFD700" size={18} />
        </TouchableOpacity>

        {Platform.OS === 'web' ? (
          <img
            src={LOGO_DATA_URI}
            alt="Sri Sumangali Logo"
            className="h-7 w-auto object-contain shrink-0"
            style={{ height: 28, width: 28, objectFit: 'contain' }}
          />
        ) : (
          <Image source={{ uri: LOGO_DATA_URI }} style={{ width: 28, height: 28 }} resizeMode="contain" />
        )}
      </View>

      {/* CENTER GROUP: Shop Title */}
      <View
        style={styles.centerGroup}
        {...(Platform.OS === 'web' ? { className: 'flex-1 min-w-0 mx-2 text-left' } : {})}
      >
        {Platform.OS === 'web' ? (
          <>
            <div className="block sm:hidden text-amber-300 font-bold text-sm tracking-wide truncate">
              SRI SUMANGALI
            </div>
            <div className="hidden sm:block text-amber-300 font-bold text-base tracking-wide truncate">
              SRI SUMANGALI THANGA MALIGAI
            </div>
          </>
        ) : (
          <Text style={styles.titleText} numberOfLines={1}>
            SRI SUMANGALI THANGA MALIGAI
          </Text>
        )}

        <Text
          style={styles.subTitleText}
          numberOfLines={1}
          {...(Platform.OS === 'web' ? { className: 'hidden sm:block text-[11px] text-teal-100/80 font-normal' } : {})}
        >
          Sales POS & Billing System
        </Text>
      </View>

      {/* RIGHT GROUP: Square Reset Button (Icon Only) */}
      <TouchableOpacity
        style={styles.resetBtn}
        onPress={onResetAll}
        {...(Platform.OS === 'web'
          ? {
            className:
              'w-8 h-8 flex items-center justify-center rounded-lg bg-teal-900/40 text-amber-300 border border-teal-700/50 shrink-0'
          }
          : {})}
      >
        <View style={styles.mobileResetBox}>
          <RotateCcw color="#FFD700" size={15} />
        </View>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#00897B',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: 12,
    paddingVertical: 10,
    elevation: 4,
    shadowColor: '#0B3C36',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0
  },
  hamburgerBtn: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(0, 105, 92, 0.5)'
  },
  centerGroup: {
    flex: 1,
    minWidth: 0,
    marginHorizontal: 8
  },
  titleText: {
    color: '#FFD700',
    fontWeight: '700',
    fontSize: 14,
    letterSpacing: 0.5
  },
  subTitleText: {
    color: 'rgba(224, 242, 241, 0.8)',
    fontSize: 11,
    fontWeight: '400',
    marginTop: 1
  },
  resetBtn: {
    flexShrink: 0
  },
  mobileResetBox: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: 'rgba(0, 77, 64, 0.4)',
    borderWidth: 1,
    borderColor: 'rgba(0, 105, 92, 0.5)'
  },
  desktopResetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(0, 77, 64, 0.4)',
    borderWidth: 1,
    borderColor: 'rgba(0, 105, 92, 0.5)'
  }
});
