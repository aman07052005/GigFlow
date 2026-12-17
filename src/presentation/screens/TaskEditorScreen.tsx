import React, { useEffect, useRef, useState } from 'react';
import { Alert, View, Pressable, StyleSheet, ScrollView, Platform, KeyboardAvoidingView } from 'react-native';
import { Button, HelperText, Text, TextInput } from 'react-native-paper';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Priority, Task, TaskInput } from '../../domain/entities/Task';
import { TASK_TEMPLATES, TaskTemplate } from '../../domain/entities/TaskTemplate';
import { formatDueDate, parseDateString, toDateString } from '../../core/utils/dates';
import { TaskBloc, TaskState } from '../blocs/TaskBloc';
import { palette } from '../theme/theme';

interface Props {
  bloc: TaskBloc;
  state: TaskState;
  task?: Task;
  editing: boolean;
  onDone: () => void;
  onCancel: () => void;
}

const priorities: { value: Priority; label: string; color: string; background: string }[] = [
  { value: 'low', label: 'Low', color: '#34603C', background: '#EBF3E8' },
  { value: 'medium', label: 'Medium', color: '#795319', background: '#FFF1D8' },
  { value: 'high', label: 'High', color: '#A33734', background: '#FBE7E4' },
];

const templateIcons = { followup: 'chatbubble-outline', delivery: 'cube-outline', invoice: 'receipt-outline' } as const;

export function TaskEditorScreen({ bloc, state, task, editing, onDone, onCancel }: Props) {
  const [title, setTitle] = useState(task?.title ?? '');
  const [description, setDescription] = useState(task?.description ?? '');
  const [dueDate, setDueDate] = useState(task?.dueDate ?? toDateString(new Date()));
  const [priority, setPriority] = useState<Priority>(task?.priority ?? 'medium');
  const [pickerOpen, setPickerOpen] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const canWrite = state.source === 'server' && !state.busy;

  const applyTemplate = (template: TaskTemplate) => {
    const fill = () => {
      setTitle(template.title);
      setDescription(template.description);
      setPriority(template.priority);
      void bloc.dispatch({ type: 'CLEAR_ERROR' });
    };

    if (title.trim() || description.trim()) {
      Alert.alert('Replace task details?', 'The template will replace the title, description and priority. Your due date will stay the same.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Use template', onPress: fill },
      ]);
    } else {
      fill();
    }
  };

  const save = async () => {
    const input: TaskInput = { title, description, dueDate, priority };
    const success = await bloc.dispatch(task ? { type: 'UPDATE', id: task.id, input } : { type: 'CREATE', input });
    if (success && mounted.current) onDone();
  };

  if (editing && !task) {
    return (
      <SafeAreaView style={styles.root}>
        <View style={styles.unavailable}>
          <Text style={styles.heading}>Task unavailable</Text>
          <Button mode="contained" onPress={onCancel}>Back to tasks</Button>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root}>
      <KeyboardAvoidingView style={styles.frame} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.topBar}>
          <Pressable onPress={onCancel} accessibilityRole="button" accessibilityLabel="Back to tasks" style={({ pressed }) => [styles.back, pressed && { opacity: 0.6 }]}>
            <Ionicons name="arrow-back" size={22} color={palette.ink} />
          </Pressable>
          <Text style={styles.topBarLabel}>Tasks</Text>
          {task && (
            <View style={[styles.statusPill, task.completed && styles.statusDone]}>
              <Text style={styles.statusText}>{task.completed ? 'Completed' : 'Incomplete'}</Text>
            </View>
          )}
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Text style={styles.heading}>{editing ? 'Edit task' : 'Create a task'}</Text>
          {state.source !== 'server' && <View style={styles.notice}>
            <Ionicons name="cloud-offline-outline" size={20} color={palette.warning} />
            <Text style={styles.noticeText}>Offline viewing. Connect to make changes.</Text>
          </View>}

          {!editing && (
            <View style={styles.templates}>
              <View style={styles.templateHeading}>
                <Ionicons name="flash-outline" size={20} color={palette.forest} />
                <Text style={styles.groupTitle}>Quick-start templates</Text>
              </View>
              <View style={styles.templateRow}>
                {TASK_TEMPLATES.map(template => (
                  <Pressable
                    key={template.id}
                    accessibilityRole="button"
                    accessibilityLabel={'Use ' + template.label + ' template'}
                    disabled={!canWrite}
                    onPress={() => applyTemplate(template)}
                    style={({ pressed }) => [styles.template, pressed && { opacity: 0.65 }]}
                  >
                    <Ionicons name={templateIcons[template.id]} size={18} color={palette.forest} />
                    <Text style={styles.templateLabel}>{template.label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}

          <View style={styles.card}>
            <Text style={styles.groupTitle}>Task information</Text>
            <TextInput
              mode="outlined"
              label="Task title"
              value={title}
              onChangeText={setTitle}
              editable={canWrite}
              maxLength={120}
              style={styles.input}
            />
            <TextInput
              mode="outlined"
              label="Description"
              value={description}
              onChangeText={setDescription}
              editable={canWrite}
              multiline
              numberOfLines={4}
              maxLength={2000}
              style={[styles.input, styles.description]}
            />
            <Text style={styles.charCount}>{description.length}/2000</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.groupTitle}>Schedule & priority</Text>

            <Text style={styles.label}>Due date</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={'Change due date: ' + formatDueDate(dueDate)}
              disabled={!canWrite}
              onPress={() => setPickerOpen(true)}
              style={styles.dateButton}
            >
              <View style={styles.dateIcon}><Ionicons name="calendar-outline" size={21} color={palette.forest} /></View>
              <Text style={styles.dateValue}>{formatDueDate(dueDate)}</Text>
              <Ionicons name="chevron-forward" size={19} color={palette.muted} />
            </Pressable>

            {pickerOpen && (
              <>
                <DateTimePicker
                  value={parseDateString(dueDate)}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={(event, date) => {
                    if (Platform.OS === 'android') setPickerOpen(false);
                    if (event.type === 'set' && date) setDueDate(toDateString(date));
                  }}
                />
                {Platform.OS === 'ios' && <Button onPress={() => setPickerOpen(false)}>Done</Button>}
              </>
            )}

            <Text style={styles.label}>Priority</Text>
            <View style={styles.priorityRow}>
              {priorities.map(item => (
                <Pressable
                  key={item.value}
                  accessibilityRole="button"
                  accessibilityState={{ selected: priority === item.value, disabled: !canWrite }}
                  disabled={!canWrite}
                  onPress={() => setPriority(item.value)}
                  style={[
                    styles.priority,
                    priority === item.value && { borderColor: item.color, backgroundColor: item.background },
                  ]}
                >
                  <View style={[styles.priorityDot, { backgroundColor: item.color }]} />
                  <Text style={[styles.priorityText, priority === item.value && { color: item.color, fontWeight: '800' }]}>
                    {item.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {!!state.error && <View style={styles.error}><HelperText type="error" visible>{state.error}</HelperText></View>}
        </ScrollView>

        <View style={styles.footer}>
          {state.source === 'server' ? (
            <Button mode="contained" loading={state.busy} disabled={!canWrite} onPress={() => void save()} contentStyle={styles.saveButton} labelStyle={styles.saveLabel}>
              {editing ? 'Save changes' : 'Create task'}
            </Button>
          ) : (
            <Button mode="contained" onPress={onCancel} contentStyle={styles.saveButton}>Back to tasks</Button>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.canvas },
  frame: { flex: 1, width: '100%', maxWidth: 640, alignSelf: 'center' },
  topBar: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 10, flexDirection: 'row', alignItems: 'center', gap: 12 },
  back: { width: 43, height: 43, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.surface, borderColor: palette.line, borderWidth: 1 },
  topBarLabel: { flex: 1, fontSize: 15, fontWeight: '700', color: palette.ink },
  statusPill: { backgroundColor: palette.pale, borderRadius: 12, paddingHorizontal: 9, paddingVertical: 6 },
  statusDone: { backgroundColor: palette.accentSoft },
  statusText: { color: palette.forest, fontSize: 11, fontWeight: '700' },
  content: { paddingHorizontal: 20, paddingVertical: 14, gap: 13, paddingBottom: 25 },
  heading: { fontSize: 33, fontWeight: '800', letterSpacing: -1.2, color: palette.ink },
  card: { backgroundColor: palette.surface, borderRadius: 23, borderWidth: 1, borderColor: palette.line, padding: 16, gap: 12 },
  groupTitle: { fontSize: 16, fontWeight: '800', color: palette.ink },
  templates: { backgroundColor: palette.accentSoft, borderRadius: 20, padding: 13, gap: 12 },
  templateHeading: { flexDirection: 'row', gap: 7, alignItems: 'center' },
  templateRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  template: { flexGrow: 1, minWidth: 88, minHeight: 52, gap: 5, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.line, borderRadius: 12, paddingHorizontal: 7, paddingVertical: 9 },
  templateLabel: { fontSize: 11, textAlign: 'center', color: palette.forest, fontWeight: '700' },
  input: { backgroundColor: palette.surface },
  description: { minHeight: 112 },
  charCount: { color: palette.muted, alignSelf: 'flex-end', fontSize: 11, marginTop: -6 },
  label: { color: palette.muted, fontSize: 12, fontWeight: '700' },
  dateButton: { flexDirection: 'row', gap: 10, alignItems: 'center', borderWidth: 1, borderColor: palette.line, padding: 10, borderRadius: 15 },
  dateIcon: { width: 37, height: 37, borderRadius: 12, backgroundColor: palette.accentSoft, alignItems: 'center', justifyContent: 'center' },
  dateValue: { flex: 1, color: palette.ink, fontWeight: '700', fontSize: 14 },
  priorityRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  priority: { flex: 1, minWidth: 75, borderWidth: 1.5, borderColor: palette.line, borderRadius: 13, paddingVertical: 13, paddingHorizontal: 6, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 5 },
  priorityDot: { width: 8, height: 8, borderRadius: 5 },
  priorityText: { color: palette.muted, fontSize: 12, fontWeight: '600' },
  notice: { backgroundColor: palette.warningSoft, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 13 },
  noticeText: { flex: 1, fontSize: 12, color: palette.warning },
  error: { backgroundColor: palette.dangerSoft, borderRadius: 12 },
  footer: { paddingHorizontal: 20, paddingTop: 9, paddingBottom: 10, backgroundColor: palette.canvas },
  saveButton: { minHeight: 52 },
  saveLabel: { fontSize: 15, fontWeight: '700' },
  unavailable: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20, padding: 24 },
});
