import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Platform,
} from 'react-native';
import {
  Sparkles,
  AlertTriangle,
  Target,
  Scale,
  RefreshCw,
  TrendingUp,
  CheckCircle2,
  Dumbbell,
} from 'lucide-react-native';
import { fetchCoachInsights } from '../services/api';
import { useAppModeStore } from '../store/useAppModeStore';

export default function AICoachCard({ activeSplit = 'Push Day', refreshTrigger = 0 }) {
  const { mode } = useAppModeStore();
  const [insights, setInsights] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadInsights = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await fetchCoachInsights(activeSplit, mode);
      setInsights(data);
    } catch (err) {
      console.warn('Failed to load coach insights:', err);
      setError('Could not update AI coach data.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadInsights();
  }, [activeSplit, refreshTrigger, mode]);

  if (!insights && isLoading) {
    return (
      <View style={styles.card}>
        <View style={styles.loadingRow}>
          <ActivityIndicator size="small" color="#FF5A1F" />
          <Text style={styles.loadingText}>Analyzing your training volume...</Text>
        </View>
      </View>
    );
  }

  if (!insights) {
    return null;
  }

  const getStatusBadge = () => {
    switch (insights.status) {
      case 'plateau_warning':
        return { label: 'Plateau Detected', bg: 'rgba(239, 68, 68, 0.12)', text: '#EF4444', border: 'rgba(239, 68, 68, 0.28)' };
      case 'volume_imbalance':
        return { label: 'Volume Imbalance', bg: 'rgba(245, 158, 11, 0.12)', text: '#F59E0B', border: 'rgba(245, 158, 11, 0.28)' };
      case 'getting_started':
        return { label: 'Getting Started', bg: 'rgba(255, 90, 31, 0.12)', text: '#FF5A1F', border: 'rgba(255, 90, 31, 0.28)' };
      case 'optimal':
      default:
        return { label: 'On Track', bg: 'rgba(34, 197, 94, 0.12)', text: '#22C55E', border: 'rgba(34, 197, 94, 0.28)' };
    }
  };

  const badge = getStatusBadge();
  const volume = insights.volumeBalance || { pushSets: 0, pullSets: 0, legsSets: 0, summary: '' };
  const plateaus = insights.plateauAlerts || [];

  return (
    <View style={styles.card}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.iconCircle}>
            <Sparkles size={16} color="#FF5A1F" />
          </View>
          <View>
            <Text style={styles.titleLabel}>Training Coach</Text>
            <View style={[styles.statusBadge, { backgroundColor: badge.bg, borderColor: badge.border }]}>
              <Text style={[styles.statusBadgeText, { color: badge.text }]}>{badge.label}</Text>
            </View>
          </View>
        </View>

        <TouchableOpacity
          onPress={loadInsights}
          style={styles.refreshBtn}
          activeOpacity={0.7}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color="#FF5A1F" />
          ) : (
            <RefreshCw size={14} color="#71717A" />
          )}
        </TouchableOpacity>
      </View>

      {/* Main Headline & Overview */}
      <Text style={styles.headlineText}>{insights.headline}</Text>
      <Text style={styles.overviewText}>{insights.overview}</Text>

      {/* Plateau Alert Box (When Lifts are Stalled) */}
      {plateaus.length > 0 && (
        <View style={styles.plateauContainer}>
          <View style={styles.plateauHeaderRow}>
            <AlertTriangle size={15} color="#EF4444" />
            <Text style={styles.plateauHeaderTitle}>Stagnation Alert & Micro-Load Advice</Text>
          </View>

          {plateaus.map((p, idx) => (
            <View key={idx} style={styles.plateauItem}>
              <View style={styles.plateauExerciseRow}>
                <Text style={styles.plateauExName}>{p.exerciseName}</Text>
                <Text style={styles.plateauMetric}>{p.currentMetric}</Text>
              </View>
              <Text style={styles.plateauObservation}>{p.observation}</Text>
              <View style={styles.prescriptionBox}>
                <Text style={styles.prescriptionLabel}>PRESCRIPTION</Text>
                <Text style={styles.prescriptionText}>{p.prescription}</Text>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Muscle Volume Balance Bar */}
      {(volume.pushSets > 0 || volume.pullSets > 0 || volume.legsSets > 0) && (
        <View style={styles.volumeBox}>
          <View style={styles.volumeHeaderRow}>
            <Scale size={14} color="#FF5A1F" />
            <Text style={styles.volumeHeaderTitle}>Volume Balance (Recent Sets)</Text>
          </View>

          <View style={styles.volumePillsRow}>
            <View style={styles.volumePill}>
              <Text style={styles.volumePillLabel}>PUSH</Text>
              <Text style={styles.volumePillValue}>{volume.pushSets} sets</Text>
            </View>
            <View style={styles.volumePill}>
              <Text style={styles.volumePillLabel}>PULL</Text>
              <Text style={styles.volumePillValue}>{volume.pullSets} sets</Text>
            </View>
            <View style={styles.volumePill}>
              <Text style={styles.volumePillLabel}>LEGS</Text>
              <Text style={styles.volumePillValue}>{volume.legsSets} sets</Text>
            </View>
          </View>

          {volume.summary ? (
            <Text style={styles.volumeSummaryText}>{volume.summary}</Text>
          ) : null}
        </View>
      )}

      {/* Today's Tactical Focus */}
      {insights.todayTarget && (
        <View style={styles.targetCard}>
          <View style={styles.targetHeader}>
            <Target size={14} color="#F59E0B" />
            <Text style={styles.targetHeaderTitle}>
              Today's Focus: {insights.todayTarget.splitFocus || activeSplit}
            </Text>
          </View>

          <View style={styles.targetContent}>
            {insights.todayTarget.keyExercise ? (
              <Text style={styles.targetKeyEx}>
                Key Lift: <Text style={styles.targetKeyExBold}>{insights.todayTarget.keyExercise}</Text>
              </Text>
            ) : null}
            <Text style={styles.targetActionText}>
              {insights.todayTarget.recommendedAction}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#121215',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.07)',
    borderRadius: 18,
    padding: 18,
    marginTop: 16,
    marginBottom: 8,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
  },
  loadingText: {
    color: '#A1A1AA',
    fontSize: 12,
    fontWeight: '500',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: 'rgba(255, 90, 31, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleLabel: {
    color: '#A1A1AA',
    fontSize: 11,
    fontWeight: '600',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    marginTop: 3,
    alignSelf: 'flex-start',
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  refreshBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: '#18181C',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.07)',
  },
  headlineText: {
    color: '#FAFAFA',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.3,
    marginTop: 4,
    marginBottom: 4,
  },
  overviewText: {
    color: '#A1A1AA',
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 14,
  },
  plateauContainer: {
    backgroundColor: 'rgba(239, 68, 68, 0.07)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.22)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  plateauHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  plateauHeaderTitle: {
    color: '#EF4444',
    fontSize: 12,
    fontWeight: '700',
  },
  plateauItem: {
    marginTop: 4,
  },
  plateauExerciseRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  plateauExName: {
    color: '#FAFAFA',
    fontSize: 13,
    fontWeight: '600',
  },
  plateauMetric: {
    color: '#F59E0B',
    fontSize: 11,
    fontWeight: '600',
  },
  plateauObservation: {
    color: '#A1A1AA',
    fontSize: 11,
    marginBottom: 6,
    lineHeight: 15,
  },
  prescriptionBox: {
    backgroundColor: '#18181C',
    borderLeftWidth: 2,
    borderLeftColor: '#FF5A1F',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 6,
  },
  prescriptionLabel: {
    color: '#FF5A1F',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  prescriptionText: {
    color: '#FAFAFA',
    fontSize: 11,
    fontWeight: '500',
    lineHeight: 16,
  },
  volumeBox: {
    backgroundColor: '#18181C',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  volumeHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  volumeHeaderTitle: {
    color: '#D4D4D8',
    fontSize: 12,
    fontWeight: '600',
  },
  volumePillsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  volumePill: {
    flex: 1,
    backgroundColor: '#121215',
    borderRadius: 8,
    paddingVertical: 7,
    alignItems: 'center',
  },
  volumePillLabel: {
    color: '#71717A',
    fontSize: 9,
    fontWeight: '700',
  },
  volumePillValue: {
    color: '#FAFAFA',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
  },
  volumeSummaryText: {
    color: '#A1A1AA',
    fontSize: 11,
    lineHeight: 16,
  },
  targetCard: {
    backgroundColor: 'rgba(255, 90, 31, 0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255, 90, 31, 0.2)',
    borderRadius: 12,
    padding: 12,
  },
  targetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  targetHeaderTitle: {
    color: '#FF5A1F',
    fontSize: 12,
    fontWeight: '700',
  },
  targetContent: {
    gap: 4,
  },
  targetKeyEx: {
    color: '#A1A1AA',
    fontSize: 11,
  },
  targetKeyExBold: {
    color: '#FAFAFA',
    fontWeight: '600',
  },
  targetActionText: {
    color: '#E4E4E7',
    fontSize: 12,
    fontWeight: '500',
    lineHeight: 17,
  },
});
