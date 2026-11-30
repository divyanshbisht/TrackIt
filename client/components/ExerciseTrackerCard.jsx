import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from 'react-native';
import {
  Check,
  Plus,
  Trash2,
  Dumbbell,
  Pencil,
  GripVertical,
  ChevronUp,
  ChevronDown,
  MoreVertical,
} from 'lucide-react-native';
import { useWorkoutStore } from '../store/useWorkoutStore';

const TYPE_CONFIG = {
  regular: { label: 'R', bg: '#27272A', text: '#FAFAFA', name: 'Regular' },
  warmup: { label: 'W', bg: '#F59E0B', text: '#09090B', name: 'Warmup' },
  drop: { label: 'D', bg: '#A855F7', text: '#FFFFFF', name: 'Drop Set' },
  failure: { label: 'F', bg: '#EF4444', text: '#FFFFFF', name: 'Failure' },
};

export default function ExerciseTrackerCard({
  exercise,
  exerciseIndex,
  totalExercises = 1,
  onEdit,
}) {
  const {
    cycleSetType,
    updateSetField,
    copyLastSet,
    removeSet,
    toggleCompleteSet,
    removeExercise,
    moveExerciseUp,
    moveExerciseDown,
    reorderExercise,
  } = useWorkoutStore();

  const [isDragOver, setIsDragOver] = useState(false);

  return (
    <View
      style={[
        styles.card,
        isDragOver && styles.cardDragOver,
      ]}
      {...(Platform.OS === 'web'
        ? {
            onDragOver: (e) => {
              e.preventDefault();
              if (!isDragOver) setIsDragOver(true);
            },
            onDragLeave: () => {
              setIsDragOver(false);
            },
            onDrop: (e) => {
              e.preventDefault();
              setIsDragOver(false);
              const fromIndex = Number(e.dataTransfer.getData('text/plain'));
              if (!isNaN(fromIndex) && fromIndex !== exerciseIndex) {
                reorderExercise(fromIndex, exerciseIndex);
              }
            },
          }
        : {})}
    >
      {/* Exercise Card Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          {Platform.OS === 'web' && totalExercises > 1 ? (
            <View
              // @ts-ignore
              draggable={true}
              onDragStart={(e) => {
                e.dataTransfer.setData('text/plain', String(exerciseIndex));
                e.dataTransfer.effectAllowed = 'move';
              }}
              style={styles.dragGrip}
              accessibilityLabel="Drag to reorder exercise"
            >
              <GripVertical size={16} color="#64748B" />
            </View>
          ) : null}

          <View style={styles.iconCircle}>
            <Dumbbell size={15} color="#FF5A1F" />
          </View>
          <View style={styles.titleContainer}>
            <Text style={styles.exerciseName} numberOfLines={1}>
              {exercise.name}
            </Text>
            <View style={styles.badgeRow}>
              <View style={styles.muscleBadge}>
                <Text style={styles.muscleBadgeText}>{exercise.muscleGroup || 'Full Body'}</Text>
              </View>
              {exercise.isCompound && (
                <View style={styles.compoundBadge}>
                  <Text style={styles.compoundBadgeText}>Compound</Text>
                </View>
              )}
            </View>
          </View>
        </View>

        <View style={styles.headerRight}>
          {totalExercises > 1 && (
            <View style={styles.arrowGroup}>
              <TouchableOpacity
                onPress={() => moveExerciseUp(exerciseIndex)}
                disabled={exerciseIndex === 0}
                style={[styles.arrowBtn, exerciseIndex === 0 && styles.arrowBtnDisabled]}
                accessibilityLabel="Move exercise up"
                activeOpacity={0.7}
              >
                <ChevronUp size={15} color={exerciseIndex === 0 ? '#334155' : '#94A3B8'} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => moveExerciseDown(exerciseIndex)}
                disabled={exerciseIndex === totalExercises - 1}
                style={[
                  styles.arrowBtn,
                  exerciseIndex === totalExercises - 1 && styles.arrowBtnDisabled,
                ]}
                accessibilityLabel="Move exercise down"
                activeOpacity={0.7}
              >
                <ChevronDown
                  size={15}
                  color={exerciseIndex === totalExercises - 1 ? '#334155' : '#94A3B8'}
                />
              </TouchableOpacity>
            </View>
          )}

          <TouchableOpacity
            onPress={() => onEdit?.(exerciseIndex)}
            style={styles.editExBtn}
            accessibilityLabel="Edit exercise"
            activeOpacity={0.7}
          >
            <Pencil size={15} color="#A1A1AA" />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => removeExercise(exerciseIndex)}
            style={styles.deleteExBtn}
            accessibilityLabel="Remove exercise"
            activeOpacity={0.7}
          >
            <Trash2 size={16} color="#71717A" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Column Headers */}
      <View style={styles.tableHeaderRow}>
        <Text style={[styles.columnLabel, styles.colSet]}>SET</Text>
        <Text style={[styles.columnLabel, styles.colType]}>TYPE</Text>
        <Text style={[styles.columnLabel, styles.colPrev]}>PREVIOUS</Text>
        <Text style={[styles.columnLabel, styles.colInput]}>KG</Text>
        <Text style={[styles.columnLabel, styles.colInput]}>REPS</Text>
        <Text style={[styles.columnLabel, styles.colDone]}>DONE</Text>
      </View>

      {/* Sets Rows */}
      {exercise.sets.map((set, setIndex) => {
        const typeInfo = TYPE_CONFIG[set.type] || TYPE_CONFIG.regular;
        const prevText =
          set.previousWeight || set.previousReps
            ? `${set.previousWeight || 0}kg × ${set.previousReps || 0}`
            : '—';

        return (
          <View
            key={setIndex}
            style={[
              styles.setRow,
              set.isCompleted && styles.completedSetRow,
            ]}
          >
            {/* Set Number */}
            <View style={styles.colSet}>
              <Text style={styles.setNumberText}>{set.setNumber}</Text>
            </View>

            {/* Set Type Badge */}
            <View style={styles.colType}>
              <TouchableOpacity
                onPress={() => cycleSetType(exerciseIndex, setIndex)}
                style={[styles.typeBadge, { backgroundColor: typeInfo.bg }]}
                accessibilityLabel={`Set type: ${typeInfo.name}. Tap to cycle.`}
              >
                <Text style={[styles.typeBadgeText, { color: typeInfo.text }]}>
                  {typeInfo.label}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Previous Ghost Performance */}
            <View style={styles.colPrev}>
              <Text style={styles.prevText} numberOfLines={1}>
                {prevText}
              </Text>
            </View>

            {/* Weight Input (Kg) */}
            <View style={styles.colInput}>
              <TextInput
                style={[
                  styles.input,
                  set.isCompleted && styles.inputCompleted,
                ]}
                keyboardType="numeric"
                value={set.weight !== undefined && set.weight !== null ? String(set.weight) : ''}
                placeholder={set.previousWeight ? String(set.previousWeight) : '0'}
                placeholderTextColor="#475569"
                onChangeText={(val) => updateSetField(exerciseIndex, setIndex, 'weight', val)}
                editable={!set.isCompleted}
                selectTextOnFocus
              />
            </View>

            {/* Reps Input */}
            <View style={styles.colInput}>
              <TextInput
                style={[
                  styles.input,
                  set.isCompleted && styles.inputCompleted,
                ]}
                keyboardType="numeric"
                value={set.reps !== undefined && set.reps !== null ? String(set.reps) : ''}
                placeholder={set.previousReps ? String(set.previousReps) : '10'}
                placeholderTextColor="#475569"
                onChangeText={(val) => updateSetField(exerciseIndex, setIndex, 'reps', val)}
                editable={!set.isCompleted}
                selectTextOnFocus
              />
            </View>

            {/* Completion Checkmark */}
            <View style={styles.colDone}>
              <TouchableOpacity
                onPress={() => toggleCompleteSet(exerciseIndex, setIndex)}
                style={[
                  styles.checkButton,
                  set.isCompleted ? styles.checkButtonActive : styles.checkButtonInactive,
                ]}
                activeOpacity={0.7}
              >
                <Check
                  size={16}
                  color={set.isCompleted ? '#09090B' : '#52525B'}
                  strokeWidth={3}
                />
              </TouchableOpacity>
            </View>
          </View>
        );
      })}

      {/* Card Actions: + Copy / Add Set & Set controls */}
      <View style={styles.footerRow}>
        <TouchableOpacity
          onPress={() => copyLastSet(exerciseIndex)}
          style={styles.addSetButton}
          activeOpacity={0.7}
        >
          <Plus size={14} color="#FAFAFA" />
          <Text style={styles.addSetButtonText}>Add Set</Text>
        </TouchableOpacity>

        {exercise.sets.length > 1 && (
          <TouchableOpacity
            onPress={() => removeSet(exerciseIndex, exercise.sets.length - 1)}
            style={styles.removeSetButton}
            activeOpacity={0.7}
          >
            <Text style={styles.removeSetButtonText}>Delete Last Set</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#121215',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.07)',
    padding: 16,
    marginBottom: 14,
  },
  cardDragOver: {
    borderColor: '#FF5A1F',
    backgroundColor: '#18181C',
    transform: [{ scale: 1.01 }],
  },
  dragGrip: {
    paddingHorizontal: 4,
    paddingVertical: 8,
    cursor: 'grab',
    marginRight: 4,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 90, 31, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  titleContainer: {
    flex: 1,
  },
  exerciseName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FAFAFA',
    letterSpacing: -0.2,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 6,
  },
  muscleBadge: {
    backgroundColor: '#18181C',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
  },
  muscleBadgeText: {
    color: '#A1A1AA',
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  compoundBadge: {
    backgroundColor: 'rgba(255, 90, 31, 0.1)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
  },
  compoundBadgeText: {
    color: '#FF5A1F',
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  arrowGroup: {
    flexDirection: 'row',
    backgroundColor: '#18181C',
    borderRadius: 7,
    marginRight: 4,
  },
  arrowBtn: {
    paddingHorizontal: 5,
    paddingVertical: 5,
  },
  arrowBtnDisabled: {
    opacity: 0.35,
  },
  editExBtn: {
    padding: 6,
    borderRadius: 7,
    backgroundColor: '#18181C',
  },
  deleteExBtn: {
    padding: 6,
    borderRadius: 7,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    marginTop: 4,
  },
  columnLabel: {
    color: '#71717A',
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.6,
  },
  colSet: {
    width: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colType: {
    width: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colPrev: {
    flex: 1.2,
    paddingHorizontal: 4,
  },
  colInput: {
    flex: 1,
    paddingHorizontal: 4,
  },
  colDone: {
    width: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    borderRadius: 10,
    marginVertical: 2,
  },
  completedSetRow: {
    backgroundColor: 'rgba(34, 197, 94, 0.06)',
  },
  setNumberText: {
    color: '#A1A1AA',
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  typeBadge: {
    width: 24,
    height: 24,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  prevText: {
    color: '#71717A',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  input: {
    backgroundColor: '#18181C',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: 8,
    color: '#FAFAFA',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    paddingVertical: Platform.OS === 'ios' ? 7 : 5,
    paddingHorizontal: 4,
    fontVariant: ['tabular-nums'],
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  inputCompleted: {
    borderColor: 'rgba(34, 197, 94, 0.35)',
    color: '#22C55E',
  },
  checkButton: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkButtonInactive: {
    backgroundColor: '#18181C',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  checkButtonActive: {
    backgroundColor: '#22C55E',
    borderWidth: 1,
    borderColor: '#22C55E',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
  },
  addSetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#18181C',
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    gap: 5,
  },
  addSetButtonText: {
    color: '#FAFAFA',
    fontSize: 12,
    fontWeight: '600',
  },
  removeSetButton: {
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  removeSetButtonText: {
    color: '#71717A',
    fontSize: 11,
    fontWeight: '500',
  },
});
