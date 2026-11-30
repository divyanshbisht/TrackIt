import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from 'react-native';
import { Timer, X, Plus, Minus, Bell } from 'lucide-react-native';
import { useWorkoutStore } from '../store/useWorkoutStore';

export default function RestTimerBanner() {
  const { activeTimerSeconds, addTimerTime, clearTimer } = useWorkoutStore();

  if (activeTimerSeconds === null) {
    return null;
  }

  const minutes = Math.floor(activeTimerSeconds / 60);
  const seconds = activeTimerSeconds % 60;
  const formattedTime = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  const isFinished = activeTimerSeconds === 0;

  return (
    <View style={styles.floatingContainer}>
      <View style={[styles.banner, isFinished && styles.bannerFinished]}>
        {/* Left icon & time */}
        <View style={styles.timeGroup}>
          <View style={[styles.iconBadge, isFinished && styles.iconBadgeFinished]}>
            {isFinished ? (
              <Bell size={16} color="#22C55E" />
            ) : (
              <Timer size={16} color="#FF5A1F" />
            )}
          </View>
          <View>
            <Text style={styles.statusLabel}>
              {isFinished ? 'REST COMPLETE!' : 'REST TIMER'}
            </Text>
            <Text
              style={[
                styles.timerDigits,
                isFinished && styles.timerDigitsFinished,
              ]}
            >
              {formattedTime}
            </Text>
          </View>
        </View>

        {/* Quick adjustments */}
        {!isFinished ? (
          <View style={styles.controlsGroup}>
            <TouchableOpacity
              onPress={() => addTimerTime(-15)}
              style={styles.pillButton}
              activeOpacity={0.7}
            >
              <Text style={styles.pillText}>-15s</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => addTimerTime(30)}
              style={styles.pillButton}
              activeOpacity={0.7}
            >
              <Text style={styles.pillText}>+30s</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={clearTimer}
              style={[styles.pillButton, styles.skipButton]}
              activeOpacity={0.7}
            >
              <Text style={styles.skipText}>Skip</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            onPress={clearTimer}
            style={[styles.pillButton, styles.dismissButton]}
            activeOpacity={0.7}
          >
            <X size={14} color="#09090B" />
            <Text style={styles.dismissText}>Dismiss</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  floatingContainer: {
    position: 'absolute',
    bottom: Platform.OS === 'web' ? 24 : 78,
    left: 16,
    right: 16,
    maxWidth: 648,
    marginHorizontal: 'auto',
    zIndex: 999,
  },
  banner: {
    backgroundColor: '#141418',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 16,
    paddingVertical: 11,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.55,
    shadowRadius: 16,
    elevation: 10,
  },
  bannerFinished: {
    borderColor: 'rgba(34, 197, 94, 0.5)',
    backgroundColor: '#0E1F14',
  },
  timeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 90, 31, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBadgeFinished: {
    backgroundColor: 'rgba(34, 197, 94, 0.18)',
  },
  statusLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#71717A',
    letterSpacing: 0.5,
  },
  timerDigits: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FAFAFA',
    fontVariant: ['tabular-nums'],
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  timerDigitsFinished: {
    color: '#22C55E',
  },
  controlsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pillButton: {
    backgroundColor: '#1E1E24',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillText: {
    color: '#D4D4D8',
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  skipButton: {
    backgroundColor: 'rgba(255, 90, 31, 0.12)',
    borderColor: 'rgba(255, 90, 31, 0.25)',
  },
  skipText: {
    color: '#FF5A1F',
    fontSize: 12,
    fontWeight: '700',
  },
  dismissButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#22C55E',
    borderColor: '#22C55E',
    paddingHorizontal: 12,
  },
  dismissText: {
    color: '#09090B',
    fontSize: 12,
    fontWeight: '700',
  },
});
