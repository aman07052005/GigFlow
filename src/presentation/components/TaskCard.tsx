import React from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { Task } from '../../domain/entities/Task';
import { formatDueDate, isOverdue, toDateString } from '../../core/utils/dates';
import { palette } from '../theme/theme';

interface Props {
  task: Task;
  canWrite: boolean;
  onEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
}

const priorityColors = {
  low: { background: '#EBF3E8', text: '#34603C', dot: '#66966E' },
  medium: { background: '#FFF1D8', text: '#795319', dot: '#C19448' },
  high: { background: '#FBE7E4', text: '#A33734', dot: '#CD6661' },
};

export function TaskCard({
  task, canWrite, onEdit, onToggle, onDelete,
}: Props) {
  const color = priorityColors[task.priority];
  const overdue = !task.completed && isOverdue(task.dueDate);
  const dueToday = !task.completed && task.dueDate === toDateString(new Date());
  const priorityText = task.priority[0].toUpperCase() + task.priority.slice(1);

  return (
    <View style={[styles.card, task.completed && styles.completeCard]}>
      <View style={styles.top}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel={task.completed ? 'Mark ' + task.title + ' incomplete' : 'Complete ' + task.title}
          accessibilityState={{ checked: task.completed, disabled: !canWrite }}
          disabled={!canWrite}
          onPress={onToggle}
          style={styles.checkTarget}
        >
          <View style={[styles.check, task.completed && styles.checked]}>
            {task.completed && <Ionicons name="checkmark" size={17} color="#FFFFFF" />}
          </View>
        </Pressable>

        <Pressable
          onPress={onEdit}
          accessibilityRole="button"
          accessibilityLabel={'View task ' + task.title}
          style={styles.main}
        >
          <View style={styles.titleRow}>
            <Text style={[styles.title, task.completed && styles.strike]} numberOfLines={2}>
              {task.title}
            </Text>
          </View>
          <Text style={styles.description} numberOfLines={2}>{task.description}</Text>
        </Pressable>

        <View style={[styles.priority, { backgroundColor: color.background }]}>
          <View style={[styles.dot, { backgroundColor: color.dot }]} />
          <Text style={[styles.priorityText, { color: color.text }]}>{priorityText}</Text>
        </View>
      </View>

      <View style={styles.details}>
        <View style={[styles.date, dueToday && styles.todayDate, overdue && styles.lateDate]}>
          <Ionicons name="calendar-outline" size={15} color={overdue ? palette.danger : dueToday ? palette.warning : palette.muted} />
          <Text style={[styles.dateText, dueToday && styles.todayText, overdue && styles.lateText]}>
            {formatDueDate(task.dueDate)}{overdue ? ' · Overdue' : dueToday ? ' · Due today' : ''}
          </Text>
        </View>
        <Text style={[styles.status, task.completed && styles.doneText]}>
          {task.completed ? 'Completed' : 'Incomplete'}
        </Text>
      </View>

      <View style={styles.bottom}>
        <Pressable
          onPress={onToggle}
          disabled={!canWrite}
          accessibilityRole="button"
          style={({ pressed }) => [styles.action, pressed && styles.pressed, !canWrite && styles.disabled]}
        >
          <Ionicons name={task.completed ? 'refresh-outline' : 'checkmark-circle-outline'} size={18} color={palette.forest} />
          <Text style={styles.actionText}>{task.completed ? 'Reopen' : 'Complete'}</Text>
        </Pressable>
        <View style={styles.rightActions}>
          <Pressable
            onPress={onEdit}
            accessibilityRole="button"
            style={({ pressed }) => [styles.action, pressed && styles.pressed]}
          >
            <Ionicons name="create-outline" size={18} color={palette.muted} />
            <Text style={styles.secondaryAction}>{canWrite ? 'Edit' : 'View'}</Text>
          </Pressable>
          <Pressable
            onPress={onDelete}
            disabled={!canWrite}
            accessibilityRole="button"
            accessibilityLabel={'Delete ' + task.title}
            style={({ pressed }) => [styles.action, pressed && styles.pressed, !canWrite && styles.disabled]}
          >
            <Ionicons name="trash-outline" size={18} color={palette.danger} />
            <Text style={styles.deleteText}>Delete</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 22,
    padding: 14,
    marginBottom: 12,
  },
  completeCard: { backgroundColor: '#F9FBF8' },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  checkTarget: { width: 38, minHeight: 44, alignItems: 'center', justifyContent: 'flex-start', paddingTop: 4 },
  check: { width: 26, height: 26, borderRadius: 9, borderWidth: 1.5, borderColor: '#A6B9AC', alignItems: 'center', justifyContent: 'center' },
  checked: { backgroundColor: palette.forest, borderColor: palette.forest },
  main: { flex: 1, minWidth: 0, paddingVertical: 2 },
  titleRow: { flexDirection: 'row', alignItems: 'center' },
  title: { flex: 1, color: palette.ink, fontWeight: '700', fontSize: 17, lineHeight: 23 },
  strike: { textDecorationLine: 'line-through', color: palette.muted },
  description: { marginTop: 5, fontSize: 13, lineHeight: 19, color: palette.muted },
  priority: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 12, paddingHorizontal: 9, paddingVertical: 7 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  priorityText: { fontSize: 11, fontWeight: '700' },
  details: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, justifyContent: 'space-between', marginTop: 14, marginLeft: 4 },
  date: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 5, paddingHorizontal: 8, backgroundColor: palette.canvas, borderRadius: 8 },
  dateText: { color: palette.muted, fontSize: 12, fontWeight: '500' },
  todayDate: { backgroundColor: palette.warningSoft },
  todayText: { color: palette.warning, fontWeight: '600' },
  lateDate: { backgroundColor: palette.dangerSoft },
  lateText: { color: palette.danger, fontWeight: '600' },
  status: { fontSize: 12, color: palette.muted, fontWeight: '600' },
  doneText: { color: palette.forest },
  bottom: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 2, marginTop: 12, paddingTop: 6, borderTopWidth: 1, borderTopColor: palette.line },
  rightActions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 5 },
  action: { minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 5 },
  actionText: { color: palette.forest, fontSize: 12, fontWeight: '700' },
  secondaryAction: { color: palette.muted, fontSize: 12, fontWeight: '600' },
  deleteText: { color: palette.danger, fontSize: 12, fontWeight: '600' },
  pressed: { opacity: 0.55 },
  disabled: { opacity: 0.4 },
});
