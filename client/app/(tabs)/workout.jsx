import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Modal,
  SafeAreaView,
  Alert,
  Platform,
} from 'react-native';
import {
  Zap,
  Plus,
  CheckCircle2,
  Trophy,
  RotateCcw,
  Sparkles,
  Dumbbell,
  Clock,
  Flame,
  Bookmark,
} from 'lucide-react-native';
import { useAppModeStore, APP_MODES } from '../../store/useAppModeStore';
import { useWorkoutStore } from '../../store/useWorkoutStore';
import { useSplitStore } from '../../store/useSplitStore';
import ExerciseTrackerCard from '../../components/ExerciseTrackerCard';
import ExerciseSearchModal from '../../components/ExerciseSearchModal';
import EditExerciseModal from '../../components/EditExerciseModal';
import {
  parseWorkoutAI,
  completeWorkoutSession,
  fetchPreviousPerformance,
} from '../../services/api';

export default function WorkoutScreen() {
  const { mode } = useAppModeStore();
  const {
    activeSplit,
    exercises,
    startTime,
    setRoutine,
    addExercise,
    updateExercise,
    replaceExercise,
    resetWorkout,
  } = useWorkoutStore();

  // Smart AI prompt input
  const [promptInput, setPromptInput] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState('');

  // Exercise search modal & Edit exercise modal state
  const [isSearchModalVisible, setIsSearchModalVisible] = useState(false);
  const [editingExerciseIndex, setEditingExerciseIndex] = useState(null);
  const [isReplacingExercise, setIsReplacingExercise] = useState(false);

  // Finishing & PR celebration state
  const [isFinishing, setIsFinishing] = useState(false);
  const [celebrationPRs, setCelebrationPRs] = useState(null);

  // Workout elapsed timer
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    let interval = null;
    if (startTime) {
      interval = setInterval(() => {
        const diff = Math.floor((Date.now() - startTime) / 1000);
        setElapsedSeconds(diff);
      }, 1000);
    } else {
      setElapsedSeconds(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [startTime]);

  const formatElapsed = (totalSec) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // AI Parse Handler
  const handleParsePrompt = async () => {
    if (!promptInput.trim()) return;
    setIsParsing(true);
    setParseError('');

    try {
      const routine = await parseWorkoutAI(promptInput.trim());
      if (routine) {
        // Fetch previous performance ghost values for parsed exercises
        const enhancedExercises = await Promise.all(
          (routine.exercises || []).map(async (ex) => {
            try {
              const prevSets = await fetchPreviousPerformance(ex.exerciseId, mode);
              const setsWithGhosts = (ex.sets || []).map((s, idx) => ({
                ...s,
                previousWeight: prevSets[idx]?.weight || prevSets[0]?.weight || 0,
                previousReps: prevSets[idx]?.reps || prevSets[0]?.reps || 0,
              }));
              return { ...ex, sets: setsWithGhosts };
            } catch (e) {
              return ex;
            }
          })
        );

        setRoutine({
          ...routine,
          exercises: enhancedExercises,
        });
        setPromptInput('');
      }
    } catch (err) {
      console.error('AI Parsing Error:', err);
      setParseError(err.message || 'Failed to parse workout. Please check your connection.');
    } finally {
      setIsParsing(false);
    }
  };

  // Add or Replace Exercise through Search Modal
  const handleSelectExercise = async (selected) => {
    try {
      const prevSets = await fetchPreviousPerformance(selected.id, mode);
      if (isReplacingExercise && editingExerciseIndex !== null) {
        replaceExercise(editingExerciseIndex, selected, prevSets);
        setIsReplacingExercise(false);
        setEditingExerciseIndex(null);
      } else {
        addExercise(selected, prevSets);
      }
    } catch (err) {
      if (isReplacingExercise && editingExerciseIndex !== null) {
        replaceExercise(editingExerciseIndex, selected, []);
        setIsReplacingExercise(false);
        setEditingExerciseIndex(null);
      } else {
        addExercise(selected, []);
      }
    }
  };

  const saveSplitTemplate = useSplitStore((s) => s.saveSplitTemplate);

  // Save manual modifications to exercise details
  const handleSaveExerciseEdit = (updatedFields) => {
    if (editingExerciseIndex !== null) {
      updateExercise(editingExerciseIndex, updatedFields);
      setEditingExerciseIndex(null);
    }
  };

  // Save current exercises as a reusable split template
  const handleSaveAsTemplate = async () => {
    if (exercises.length === 0) {
      Alert.alert('Empty Routine', 'Add exercises before saving as a template.');
      return;
    }
    const splitName = activeSplit || 'Custom Split';
    await saveSplitTemplate(splitName, exercises);
    Alert.alert(
      'Template Saved',
      `Saved ${exercises.length} exercise(s) as your default routine for "${splitName}". Next time you select it on the dashboard, it will load with 1 click!`
    );
  };

  // Finish Workout Session
  const handleFinishWorkout = async () => {
    if (exercises.length === 0) {
      Alert.alert('Empty Session', 'Add at least one exercise before completing.');
      return;
    }

    // Check if at least one set is completed
    const completedCount = exercises.reduce(
      (total, ex) => total + ex.sets.filter((s) => s.isCompleted).length,
      0
    );

    if (completedCount === 0) {
      Alert.alert(
        'No Sets Completed',
        'Please mark at least one set as completed before finishing the workout.'
      );
      return;
    }

    setIsFinishing(true);

    try {
      const workoutPayload = {
        splitName: activeSplit || 'Custom Day',
        durationSeconds: elapsedSeconds || 0,
        date: new Date().toISOString(),
        exercises,
      };

      const result = await completeWorkoutSession(workoutPayload, mode);

      if (result.newPRs && result.newPRs.length > 0) {
        setCelebrationPRs(result.newPRs);
      } else {
        Alert.alert('Workout Logged', 'Great session! Your workout has been saved successfully.');
        resetWorkout();
      }
    } catch (err) {
      console.error('Failed to complete workout:', err);
      Alert.alert('Error', 'Could not save workout. Please try again.');
    } finally {
      setIsFinishing(false);
    }
  };

  const handleDismissCelebration = () => {
    setCelebrationPRs(null);
    resetWorkout();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Dynamic Header Section */}
        <View style={styles.topHeader}>
          <View style={styles.splitInfoRow}>
            <View>
              <Text style={styles.activeSplitText}>{activeSplit || 'Active Workout'}</Text>
              {startTime && (
                <View style={styles.timerRow}>
                  <Clock size={12} color="#FF5A1F" />
                  <Text style={styles.elapsedText}>{formatElapsed(elapsedSeconds)}</Text>
                </View>
              )}
            </View>

            {exercises.length > 0 && (
              <TouchableOpacity
                onPress={() => {
                  if (Platform.OS === 'web') {
                    if (typeof window !== 'undefined' && window.confirm) {
                      if (window.confirm('Are you sure you want to discard this workout?')) {
                        resetWorkout();
                      }
                    } else {
                      resetWorkout();
                    }
                  } else {
                    Alert.alert(
                      'Discard Session?',
                      'Are you sure you want to discard this workout?',
                      [
                        { text: 'Cancel', style: 'cancel' },
                        { text: 'Discard', style: 'destructive', onPress: resetWorkout },
                      ]
                    );
                  }
                }}
                style={styles.discardBtn}
              >
                <RotateCcw size={16} color="#71717A" />
              </TouchableOpacity>
            )}
          </View>

          {/* SMART AI Mode: Natural-Language Input Bar */}
          {mode === APP_MODES.SMART_AI ? (
            <View style={styles.aiBarContainer}>
              <View style={styles.aiInputWrapper}>
                <Sparkles size={16} color="#FF5A1F" style={styles.aiIcon} />
                <TextInput
                  style={styles.aiInput}
                  placeholder="bench 3x8, incline db 3x10, lateral raises 4 sets..."
                  placeholderTextColor="#52525B"
                  value={promptInput}
                  onChangeText={setPromptInput}
                  returnKeyType="done"
                  onSubmitEditing={handleParsePrompt}
                />
              </View>

              <TouchableOpacity
                onPress={handleParsePrompt}
                style={[styles.parseButton, isParsing && styles.parseButtonDisabled]}
                disabled={isParsing || !promptInput.trim()}
                activeOpacity={0.8}
              >
                {isParsing ? (
                  <ActivityIndicator size="small" color="#FAFAFA" />
                ) : (
                  <>
                    <Zap size={14} color="#FAFAFA" />
                    <Text style={styles.parseButtonText}>Parse</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          ) : (
            /* OFFLINE & ONLINE Mode: Prominent "+ Add Exercise" Button */
            <TouchableOpacity
              onPress={() => setIsSearchModalVisible(true)}
              style={styles.addExerciseMainBtn}
              activeOpacity={0.8}
            >
              <Plus size={18} color="#09090B" strokeWidth={2.5} />
              <Text style={styles.addExerciseMainText}>Add Exercise</Text>
            </TouchableOpacity>
          )}

          {parseError ? <Text style={styles.parseErrorText}>{parseError}</Text> : null}
        </View>

        {/* Exercises List / Empty State */}
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {exercises.length > 0 ? (
            <>
              {exercises.map((exercise, index) => (
                <ExerciseTrackerCard
                  key={`${exercise.exerciseId}-${index}`}
                  exercise={exercise}
                  exerciseIndex={index}
                  totalExercises={exercises.length}
                  onEdit={() => setEditingExerciseIndex(index)}
                />
              ))}

              {/* Exercise Action Buttons */}
              <View style={styles.actionRowContainer}>
                <TouchableOpacity
                  onPress={() => {
                    setIsReplacingExercise(false);
                    setIsSearchModalVisible(true);
                  }}
                  style={styles.secondaryAddBtn}
                  activeOpacity={0.7}
                >
                  <Plus size={16} color="#FAFAFA" />
                  <Text style={styles.secondaryAddText}>Add Exercise</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleSaveAsTemplate}
                  style={styles.saveTemplateBtn}
                  activeOpacity={0.7}
                >
                  <Bookmark size={15} color="#FF5A1F" />
                  <Text style={styles.saveTemplateText}>Save Routine</Text>
                </TouchableOpacity>
              </View>

              {/* Finish Workout Button */}
              <TouchableOpacity
                onPress={handleFinishWorkout}
                style={[styles.finishBtn, isFinishing && styles.finishBtnDisabled]}
                disabled={isFinishing}
                activeOpacity={0.85}
              >
                {isFinishing ? (
                  <ActivityIndicator size="small" color="#0B0F17" />
                ) : (
                  <>
                    <CheckCircle2 size={20} color="#0B0F17" />
                    <Text style={styles.finishBtnText}>Finish Workout</Text>
                  </>
                )}
              </TouchableOpacity>
            </>
          ) : (
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIconCircle}>
                <Dumbbell size={32} color="#FF5A1F" />
              </View>
              <Text style={styles.emptyTitle}>Ready to Train</Text>
              <Text style={styles.emptySubtitle}>
                {mode === APP_MODES.SMART_AI
                  ? 'Type your routine above (e.g. "bench 3x8, db incline 3x10") or browse the catalog below.'
                  : 'Search from the exercise catalog to build your session.'}
              </Text>

              <TouchableOpacity
                onPress={() => {
                  setIsReplacingExercise(false);
                  setIsSearchModalVisible(true);
                }}
                style={styles.emptyActionBtn}
                activeOpacity={0.8}
              >
                <Plus size={16} color="#09090B" />
                <Text style={styles.emptyActionText}>Browse Exercises</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>

        {/* Edit Exercise Modal */}
        <EditExerciseModal
          visible={editingExerciseIndex !== null && !isReplacingExercise}
          exercise={editingExerciseIndex !== null ? exercises[editingExerciseIndex] : null}
          onClose={() => setEditingExerciseIndex(null)}
          onSave={handleSaveExerciseEdit}
          onOpenLibraryReplace={() => {
            setIsReplacingExercise(true);
            setIsSearchModalVisible(true);
          }}
        />

        {/* Exercise Search Modal */}
        <ExerciseSearchModal
          visible={isSearchModalVisible}
          onClose={() => {
            setIsSearchModalVisible(false);
            setIsReplacingExercise(false);
          }}
          onSelectExercise={handleSelectExercise}
        />

        {/* 🏆 PR Celebration Modal */}
        <Modal
          visible={celebrationPRs !== null}
          animationType="fade"
          transparent={true}
          onRequestClose={handleDismissCelebration}
        >
          <View style={styles.prModalOverlay}>
            <View style={styles.prModalCard}>
              <View style={styles.trophyGlow}>
                <Trophy size={48} color="#10B981" />
              </View>

              <Text style={styles.prModalTitle}>NEW PERSONAL RECORD!</Text>
              <Text style={styles.prModalSubtitle}>
                You shattered your previous records this session!
              </Text>

              <View style={styles.prList}>
                {(celebrationPRs || []).map((pr, i) => (
                  <View key={i} style={styles.celebrationRow}>
                    <View style={styles.celebrationRowLeft}>
                      <Text style={styles.celebrationName}>{pr.exerciseName}</Text>
                      <Text style={styles.celebrationPrev}>
                        Previous: {pr.previousWeight > 0 ? `${pr.previousWeight} kg` : 'First log'}
                      </Text>
                    </View>
                    <View style={styles.celebrationRowRight}>
                      <Text style={styles.celebrationMax}>{pr.maxWeight} kg</Text>
                      <Text style={styles.celebrationReps}>× {pr.repsAtMax} reps</Text>
                    </View>
                  </View>
                ))}
              </View>

              <TouchableOpacity
                onPress={handleDismissCelebration}
                style={styles.celebrationDoneBtn}
                activeOpacity={0.85}
              >
                <Text style={styles.celebrationDoneText}>Celebrate & Complete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#09090B',
  },
  container: {
    flex: 1,
  },
  topHeader: {
    paddingHorizontal: 18,
    paddingTop: Platform.OS === 'android' ? 36 : 14,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.07)',
  },
  splitInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  activeSplitText: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FAFAFA',
    letterSpacing: -0.5,
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 3,
  },
  elapsedText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FF5A1F',
    fontVariant: ['tabular-nums'],
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  discardBtn: {
    padding: 8,
    borderRadius: 10,
    backgroundColor: '#18181C',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  aiBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  aiInputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#121215',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 11 : 7,
  },
  aiIcon: {
    marginRight: 8,
  },
  aiInput: {
    flex: 1,
    color: '#FAFAFA',
    fontSize: 13,
  },
  parseButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FF5A1F',
    paddingVertical: 11,
    paddingHorizontal: 15,
    borderRadius: 12,
    gap: 5,
  },
  parseButtonDisabled: {
    opacity: 0.45,
  },
  parseButtonText: {
    color: '#FAFAFA',
    fontSize: 13,
    fontWeight: '700',
  },
  addExerciseMainBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAFAFA',
    paddingVertical: 13,
    borderRadius: 12,
    gap: 7,
  },
  addExerciseMainText: {
    color: '#09090B',
    fontSize: 14,
    fontWeight: '700',
  },
  parseErrorText: {
    color: '#EF4444',
    fontSize: 12,
    marginTop: 6,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 120,
  },
  actionRowContainer: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  secondaryAddBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#121215',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 12,
    paddingVertical: 13,
    gap: 7,
  },
  secondaryAddText: {
    color: '#FAFAFA',
    fontSize: 13,
    fontWeight: '600',
  },
  saveTemplateBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 90, 31, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 90, 31, 0.25)',
    borderRadius: 12,
    paddingVertical: 13,
    gap: 7,
  },
  saveTemplateText: {
    color: '#FF5A1F',
    fontSize: 13,
    fontWeight: '600',
  },
  finishBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#22C55E',
    borderRadius: 14,
    paddingVertical: 16,
    gap: 8,
    marginBottom: 20,
  },
  finishBtnDisabled: {
    opacity: 0.6,
  },
  finishBtnText: {
    color: '#09090B',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  emptyContainer: {
    paddingVertical: 64,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  emptyIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 90, 31, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    color: '#FAFAFA',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
    marginBottom: 6,
  },
  emptySubtitle: {
    color: '#71717A',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 22,
  },
  emptyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAFAFA',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    gap: 6,
  },
  emptyActionText: {
    color: '#09090B',
    fontSize: 13,
    fontWeight: '700',
  },
  prModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(4, 4, 5, 0.88)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  prModalCard: {
    backgroundColor: '#121215',
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.35)',
    borderRadius: 22,
    padding: 24,
    width: '100%',
    maxWidth: 440,
    alignItems: 'center',
  },
  trophyGlow: {
    width: 76,
    height: 76,
    borderRadius: 24,
    backgroundColor: 'rgba(34, 197, 94, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  prModalTitle: {
    color: '#22C55E',
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  prModalSubtitle: {
    color: '#A1A1AA',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 18,
  },
  prList: {
    width: '100%',
    gap: 8,
    marginBottom: 20,
  },
  celebrationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#18181C',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: 12,
    padding: 12,
  },
  celebrationRowLeft: {
    flex: 1,
    marginRight: 10,
  },
  celebrationName: {
    color: '#FAFAFA',
    fontSize: 14,
    fontWeight: '600',
  },
  celebrationPrev: {
    color: '#71717A',
    fontSize: 11,
    marginTop: 2,
  },
  celebrationRowRight: {
    alignItems: 'flex-end',
  },
  celebrationMax: {
    color: '#22C55E',
    fontSize: 18,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  celebrationReps: {
    color: '#A1A1AA',
    fontSize: 11,
    fontWeight: '600',
  },
  celebrationDoneBtn: {
    backgroundColor: '#FAFAFA',
    borderRadius: 12,
    paddingVertical: 14,
    width: '100%',
    alignItems: 'center',
  },
  celebrationDoneText: {
    color: '#09090B',
    fontSize: 14,
    fontWeight: '700',
  },
});
