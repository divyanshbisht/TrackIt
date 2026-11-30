import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Switch,
  SafeAreaView,
  Platform,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Trophy,
  Plus,
  Flame,
  ChevronRight,
  Shield,
  Cloud,
  Zap,
  Clock,
  Dumbbell,
  Pencil,
  RotateCcw,
  History,
  Calendar,
  Sliders,
} from 'lucide-react-native';
import { useAppModeStore, APP_MODES } from '../../store/useAppModeStore';
import { useSettingsStore } from '../../store/useSettingsStore';
import { useWorkoutStore } from '../../store/useWorkoutStore';
import { useSplitStore } from '../../store/useSplitStore';
import {
  fetchPersonalRecords,
  fetchWorkoutHistory,
  deleteWorkoutSession,
  fetchPreviousPerformance,
} from '../../services/api';
import WorkoutHistoryCard from '../../components/WorkoutHistoryCard';
import CustomizeSplitModal from '../../components/CustomizeSplitModal';
import ManageSplitsModal from '../../components/ManageSplitsModal';
import AICoachCard from '../../components/AICoachCard';

export default function HomeScreen() {
  const router = useRouter();
  const { mode } = useAppModeStore();
  const { isRestTimerEnabled, toggleRestTimer, defaultRestDuration } = useSettingsStore();
  const {
    activeSplit,
    setActiveSplit,
    loadSplitRoutine,
    loadPastWorkoutAsActive,
  } = useWorkoutStore();
  const { splits, loadSplits, saveSplitTemplate } = useSplitStore();

  const [prs, setPrs] = useState([]);
  const [history, setHistory] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [isStartingSplit, setIsStartingSplit] = useState(false);
  const [isCustomizeOpen, setIsCustomizeOpen] = useState(false);
  const [isManageSplitsOpen, setIsManageSplitsOpen] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Load all PRs and past workouts
  const loadData = useCallback(async () => {
    try {
      const [records, pastSessions] = await Promise.all([
        fetchPersonalRecords(mode).catch(() => []),
        fetchWorkoutHistory(mode).catch(() => []),
      ]);
      setPrs(records || []);
      setHistory(pastSessions || []);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    }
  }, [mode]);

  useEffect(() => {
    loadSplits();
    loadData();
  }, [loadData]);

  const onRefresh = async () => {
    setRefreshing(true);
    setRefreshTrigger((prev) => prev + 1);
    await loadData();
    setRefreshing(false);
  };

  // Determine active split object
  const splitKeys = Object.keys(splits);
  const currentSplitKey =
    splitKeys.find(
      (k) =>
        k.toLowerCase() === (activeSplit || '').toLowerCase() ||
        k.toLowerCase().startsWith((activeSplit || '').toLowerCase().replace(/ day$/, ''))
    ) || splitKeys[0] || 'Push Day';

  const currentSplit = splits[currentSplitKey] || {
    name: currentSplitKey,
    description: 'Custom Routine',
    exercises: [],
  };

  // 1-Click Launch a Split Routine
  const handleStartSplitRoutine = async (splitKey) => {
    const targetSplit = splits[splitKey] || currentSplit;
    setIsStartingSplit(true);

    try {
      // Parallel fetch ghost previous performance for each exercise in this split
      const ghostMap = {};
      await Promise.all(
        (targetSplit.exercises || []).map(async (ex) => {
          try {
            const prevSets = await fetchPreviousPerformance(ex.exerciseId, mode);
            ghostMap[ex.exerciseId] = prevSets;
          } catch (e) {
            ghostMap[ex.exerciseId] = [];
          }
        })
      );

      loadSplitRoutine(targetSplit.name, targetSplit.exercises, ghostMap);
      router.push('/(tabs)/workout');
    } catch (err) {
      console.error('Failed to start split routine:', err);
      router.push('/(tabs)/workout');
    } finally {
      setIsStartingSplit(false);
    }
  };

  // Start an empty session with the active split name
  const handleStartEmptyWorkout = () => {
    setActiveSplit(currentSplitKey);
    router.push('/(tabs)/workout');
  };

  // 1-Click Repeat a Past Workout from History
  const handleRepeatWorkout = async (pastWorkout) => {
    try {
      const ghostMap = {};
      await Promise.all(
        (pastWorkout.exercises || []).map(async (ex) => {
          try {
            const prevSets = await fetchPreviousPerformance(ex.exerciseId, mode);
            ghostMap[ex.exerciseId] = prevSets;
          } catch (e) {
            ghostMap[ex.exerciseId] = [];
          }
        })
      );
      loadPastWorkoutAsActive(pastWorkout, ghostMap);
      router.push('/(tabs)/workout');
    } catch (err) {
      loadPastWorkoutAsActive(pastWorkout, {});
      router.push('/(tabs)/workout');
    }
  };

  // Delete a Workout Session from History
  const handleDeleteWorkout = async (workoutId) => {
    try {
      await deleteWorkoutSession(workoutId, mode);
      setHistory((prev) => prev.filter((w) => (w._id || w.id) !== workoutId));
    } catch (err) {
      console.error('Failed to delete workout:', err);
    }
  };

  const renderModeBadge = () => {
    switch (mode) {
      case APP_MODES.OFFLINE:
        return (
          <TouchableOpacity
            onPress={() => router.push('/(tabs)/settings')}
            style={[styles.modePill, styles.modeOffline]}
            activeOpacity={0.7}
          >
            <Shield size={12} color="#A1A1AA" />
            <Text style={styles.modeOfflineText}>Offline</Text>
          </TouchableOpacity>
        );
      case APP_MODES.ONLINE:
        return (
          <TouchableOpacity
            onPress={() => router.push('/(tabs)/settings')}
            style={[styles.modePill, styles.modeOnline]}
            activeOpacity={0.7}
          >
            <Cloud size={12} color="#22C55E" />
            <Text style={styles.modeOnlineText}>Online</Text>
          </TouchableOpacity>
        );
      case APP_MODES.SMART_AI:
      default:
        return (
          <TouchableOpacity
            onPress={() => router.push('/(tabs)/settings')}
            style={[styles.modePill, styles.modeAI]}
            activeOpacity={0.7}
          >
            <Zap size={12} color="#FF5A1F" />
            <Text style={styles.modeAIText}>Smart AI</Text>
          </TouchableOpacity>
        );
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FF4D1A" />
        }
      >
        {/* Top Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.brandTitle}>TrackIt</Text>
            <View style={styles.activeSplitBadge}>
              <Text style={styles.activeSplitText}>{currentSplitKey}</Text>
            </View>
          </View>

          <View style={styles.headerRight}>
            {renderModeBadge()}
          </View>
        </View>

        {/* Split Switcher Horizontal List */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Splits & Routines</Text>
          <TouchableOpacity
            onPress={() => setIsManageSplitsOpen(true)}
            style={styles.manageSplitsBtn}
            activeOpacity={0.7}
          >
            <Sliders size={13} color="#A1A1AA" />
            <Text style={styles.manageSplitsText}>Programs</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.splitList}
        >
          {splitKeys.map((splitKey) => {
            const isCurrent = splitKey === currentSplitKey;
            return (
              <TouchableOpacity
                key={splitKey}
                onPress={() => setActiveSplit(splitKey)}
                style={[styles.splitChip, isCurrent && styles.splitChipActive]}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.splitChipText,
                    isCurrent && styles.splitChipTextActive,
                  ]}
                >
                  {splitKey}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* 1-Click Launch Active Split Card */}
        <View style={styles.splitLaunchCard}>
          <View style={styles.splitLaunchTop}>
            <View style={styles.splitIconCircle}>
              <Dumbbell size={20} color="#FF4D1A" />
            </View>
            <View style={styles.splitLaunchInfo}>
              <Text style={styles.splitLaunchTitle}>{currentSplit.name}</Text>
              <Text style={styles.splitLaunchDesc}>
                {currentSplit.description || `${(currentSplit.exercises || []).length} exercises configured`}
              </Text>
            </View>
          </View>

          {/* Exercise Preview Chips or Empty State */}
          {(currentSplit.exercises || []).length > 0 ? (
            <View style={styles.exerciseChipsContainer}>
              {(currentSplit.exercises || []).map((ex, idx) => (
                <View key={`${ex.exerciseId}-${idx}`} style={styles.exerciseChip}>
                  <Text style={styles.exerciseChipText} numberOfLines={1}>
                    {ex.name}
                  </Text>
                  <Text style={styles.exerciseChipSets}>{ex.defaultSets || 3}s</Text>
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.emptySplitBox}>
              <Text style={styles.emptySplitTitle}>No exercises assigned yet</Text>
              <Text style={styles.emptySplitSubtitle}>
                Exercises & sets come later! Tap below to start your workout and build it as you train, or tap Customize to add movements now.
              </Text>
            </View>
          )}

          {/* Action Row */}
          <View style={styles.splitActionRow}>
            <TouchableOpacity
              onPress={() => handleStartSplitRoutine(currentSplitKey)}
              style={styles.launchBtn}
              activeOpacity={0.85}
              disabled={isStartingSplit}
            >
              {isStartingSplit ? (
                <ActivityIndicator size="small" color="#09090B" />
              ) : (
                <>
                  <Zap size={16} color="#09090B" fill="#09090B" />
                  <Text style={styles.launchBtnText}>
                    {(currentSplit.exercises || []).length > 0
                      ? `Start ${currentSplit.name}`
                      : `Start ${currentSplit.name} (Build As You Go)`}
                  </Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setIsCustomizeOpen(true)}
              style={styles.customizeSplitBtn}
              activeOpacity={0.7}
            >
              <Pencil size={14} color="#A0A0A0" />
              <Text style={styles.customizeSplitText}>Customize</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Start Empty Workout Secondary Link */}
        <TouchableOpacity
          onPress={handleStartEmptyWorkout}
          style={styles.emptyStartLink}
          activeOpacity={0.7}
        >
          <Plus size={16} color="#5A5A5A" />
          <Text style={styles.emptyStartText}>Or start a blank session without template</Text>
        </TouchableOpacity>

        {/* 🤖 AI Strength Coach (Plateau Detection & Volume Balancer) */}
        <AICoachCard activeSplit={currentSplitKey} refreshTrigger={refreshTrigger} />

        {/* Workout History Section */}
        <View style={styles.sectionHeaderRow}>
          <View style={styles.titleWithIcon}>
            <History size={15} color="#FF5A1F" />
            <Text style={styles.sectionTitle}>Recent Sessions</Text>
          </View>
          <Text style={styles.prCountText}>{history.length} logged</Text>
        </View>

        {history.length > 0 ? (
          history.map((w, index) => (
            <WorkoutHistoryCard
              key={w._id || w.id || index}
              workout={w}
              onRepeat={handleRepeatWorkout}
              onDelete={handleDeleteWorkout}
            />
          ))
        ) : (
          <View style={styles.emptyHistoryBox}>
            <History size={32} color="#2E2E2E" />
            <Text style={styles.emptyHistoryTitle}>No past workouts logged yet</Text>
            <Text style={styles.emptyHistorySubtitle}>
              Completed workout sessions will show up right here with your full sets, weights, and reps.
            </Text>
          </View>
        )}

        {/* PR Showcase */}
        <View style={styles.prHeaderRow}>
          <View style={styles.titleWithIcon}>
            <Trophy size={15} color="#F59E0B" />
            <Text style={styles.sectionTitle}>Personal Records</Text>
          </View>
          <Text style={styles.prCountText}>{prs.length} total</Text>
        </View>

        {prs.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.prCardsContainer}
          >
            {prs.map((pr, index) => {
              const formattedDate = pr.achievedAt
                ? new Date(pr.achievedAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                  })
                : 'Recent';

              return (
                <View key={pr.exerciseId || index} style={styles.prCard}>
                  <View style={styles.prCardHeader}>
                    <View style={styles.trophyPill}>
                      <Trophy size={12} color="#1DB954" />
                      <Text style={styles.trophyPillText}>PR</Text>
                    </View>
                    <Text style={styles.prDateText}>{formattedDate}</Text>
                  </View>

                  <Text style={styles.prExerciseName} numberOfLines={2}>
                    {pr.exerciseName}
                  </Text>

                  <View style={styles.prStatsRow}>
                    <Text style={styles.prWeightText}>{pr.maxWeight} kg</Text>
                    <Text style={styles.prRepsText}>× {pr.repsAtMax} reps</Text>
                  </View>
                </View>
              );
            })}
          </ScrollView>
        ) : (
          <View style={styles.emptyPrBox}>
            <Trophy size={28} color="#2E2E2E" />
            <Text style={styles.emptyPrTitle}>No records logged yet</Text>
            <Text style={styles.emptyPrSubtitle}>
              Complete sets in the workout tab to automatically establish your personal records.
            </Text>
          </View>
        )}

        {/* Rest Timer Quick Toggle */}
        <View style={styles.toggleCard}>
          <View style={styles.toggleLeft}>
            <View style={styles.timerIconBox}>
              <Clock size={20} color="#FF4D1A" />
            </View>
            <View>
              <Text style={styles.toggleTitle}>Auto Rest Timer</Text>
              <Text style={styles.toggleSubtitle}>
                Starts {defaultRestDuration}s countdown upon checking a set
              </Text>
            </View>
          </View>
          <Switch
            value={isRestTimerEnabled}
            onValueChange={toggleRestTimer}
            trackColor={{ false: '#282828', true: '#FF4D1A' }}
            thumbColor={isRestTimerEnabled ? '#FFFFFF' : '#5A5A5A'}
          />
        </View>
      </ScrollView>

      {/* Customize Split Modal */}
      <CustomizeSplitModal
        visible={isCustomizeOpen}
        splitName={currentSplitKey}
        initialExercises={currentSplit.exercises || []}
        onClose={() => setIsCustomizeOpen(false)}
        onSave={(name, updatedExs) => saveSplitTemplate(name, updatedExs)}
      />

      {/* Program Presets & Split Management Modal */}
      <ManageSplitsModal
        visible={isManageSplitsOpen}
        onClose={() => setIsManageSplitsOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#09090B',
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 18,
    paddingTop: Platform.OS === 'android' ? 36 : 18,
    paddingBottom: 110,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 22,
  },
  brandTitle: {
    fontSize: 30,
    fontWeight: '800',
    color: '#FAFAFA',
    letterSpacing: -1.1,
  },
  activeSplitBadge: {
    backgroundColor: 'rgba(255, 90, 31, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  activeSplitText: {
    color: '#FF5A1F',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  modePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    gap: 5,
  },
  modeOffline: {
    backgroundColor: '#18181C',
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  modeOfflineText: {
    color: '#A1A1AA',
    fontSize: 11,
    fontWeight: '600',
  },
  modeOnline: {
    backgroundColor: 'rgba(34, 197, 94, 0.1)',
    borderColor: 'rgba(34, 197, 94, 0.25)',
  },
  modeOnlineText: {
    color: '#22C55E',
    fontSize: 11,
    fontWeight: '600',
  },
  modeAI: {
    backgroundColor: 'rgba(255, 90, 31, 0.1)',
    borderColor: 'rgba(255, 90, 31, 0.28)',
  },
  modeAIText: {
    color: '#FF5A1F',
    fontSize: 11,
    fontWeight: '700',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 10,
  },
  manageSplitsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#18181C',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    gap: 5,
  },
  manageSplitsText: {
    color: '#D4D4D8',
    fontSize: 11,
    fontWeight: '600',
  },
  titleWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  sectionTitle: {
    color: '#D4D4D8',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  splitList: {
    gap: 8,
    paddingVertical: 4,
  },
  splitChip: {
    backgroundColor: '#121215',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.07)',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
  },
  splitChipActive: {
    backgroundColor: '#FF5A1F',
    borderColor: '#FF5A1F',
  },
  splitChipText: {
    color: '#A1A1AA',
    fontSize: 13,
    fontWeight: '600',
  },
  splitChipTextActive: {
    color: '#FAFAFA',
    fontWeight: '700',
  },
  splitLaunchCard: {
    backgroundColor: '#121215',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.07)',
    borderRadius: 18,
    padding: 18,
    marginTop: 12,
  },
  splitLaunchTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  splitIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 90, 31, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  splitLaunchInfo: {
    flex: 1,
  },
  splitLaunchTitle: {
    color: '#FAFAFA',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  splitLaunchDesc: {
    color: '#71717A',
    fontSize: 12,
    marginTop: 2,
  },
  exerciseChipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 16,
  },
  exerciseChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#18181C',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 7,
    gap: 6,
    maxWidth: '48%',
  },
  exerciseChipText: {
    color: '#E4E4E7',
    fontSize: 11,
    fontWeight: '500',
    flexShrink: 1,
  },
  exerciseChipSets: {
    color: '#FF5A1F',
    fontSize: 10,
    fontWeight: '700',
  },
  emptySplitBox: {
    backgroundColor: '#18181C',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  emptySplitTitle: {
    color: '#FAFAFA',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 4,
  },
  emptySplitSubtitle: {
    color: '#71717A',
    fontSize: 12,
    lineHeight: 17,
  },
  splitActionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  launchBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAFAFA',
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 12,
    gap: 7,
  },
  launchBtnText: {
    color: '#09090B',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  customizeSplitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#18181C',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderRadius: 12,
    gap: 6,
  },
  customizeSplitText: {
    color: '#D4D4D8',
    fontSize: 13,
    fontWeight: '600',
  },
  emptyStartLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    marginTop: 6,
    gap: 6,
  },
  emptyStartText: {
    color: '#5A5A5A',
    fontSize: 12,
    fontWeight: '500',
  },
  emptyHistoryBox: {
    backgroundColor: '#121215',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.07)',
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  emptyHistoryTitle: {
    color: '#FAFAFA',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 10,
  },
  emptyHistorySubtitle: {
    color: '#71717A',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 17,
  },
  prHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 10,
  },
  prCountText: {
    color: '#71717A',
    fontSize: 12,
    fontWeight: '500',
  },
  prCardsContainer: {
    gap: 12,
    paddingVertical: 4,
  },
  prCard: {
    backgroundColor: '#121215',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.07)',
    borderRadius: 16,
    padding: 14,
    width: 168,
  },
  prCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  trophyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(34, 197, 94, 0.1)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    gap: 4,
  },
  trophyPillText: {
    color: '#22C55E',
    fontSize: 10,
    fontWeight: '700',
  },
  prDateText: {
    color: '#71717A',
    fontSize: 10,
    fontWeight: '500',
  },
  prExerciseName: {
    color: '#FAFAFA',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    minHeight: 36,
  },
  prStatsRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  prWeightText: {
    color: '#22C55E',
    fontSize: 20,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  prRepsText: {
    color: '#A1A1AA',
    fontSize: 12,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  emptyPrBox: {
    backgroundColor: '#121215',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.07)',
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyPrTitle: {
    color: '#FAFAFA',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 10,
  },
  emptyPrSubtitle: {
    color: '#71717A',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 17,
  },
  toggleCard: {
    backgroundColor: '#121215',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.07)',
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 24,
  },
  toggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  timerIconBox: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: 'rgba(255, 90, 31, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleTitle: {
    color: '#FAFAFA',
    fontSize: 14,
    fontWeight: '600',
  },
  toggleSubtitle: {
    color: '#71717A',
    fontSize: 11,
    marginTop: 2,
  },
});
