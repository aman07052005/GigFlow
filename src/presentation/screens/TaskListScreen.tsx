import React, { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import {
  Alert,
  AppState,
  FlatList,
  Keyboard,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { ActivityIndicator, Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { Task, PriorityFilter, StatusFilter } from '../../domain/entities/Task';
import { formatDueDate, isOverdue } from '../../core/utils/dates';
import { DeadlineView, filterTaskDiscovery } from '../../domain/usecases/TaskDiscovery';
import { TaskDiscoveryBloc } from '../blocs/TaskDiscoveryBloc';
import { TaskBloc, TaskState } from '../blocs/TaskBloc';
import { TaskCard } from '../components/TaskCard';
import { BrandMark } from '../components/BrandMark';
import { palette } from '../theme/theme';

interface Props {
  bloc: TaskBloc;
  state: TaskState;
  authError: string | null;
  authBusy: boolean;
  email: string;
  onCreate: () => void;
  onEdit: (taskId: string) => void;
  onSignOut: () => void;
  onDismissAuthError: () => void;
}

const statuses: { label: string; value: StatusFilter }[] = [
  { label: 'All', value: 'all' },
  { label: 'Incomplete', value: 'incomplete' },
  { label: 'Completed', value: 'completed' },
];

const priorities: PriorityFilter[] = ['all', 'low', 'medium', 'high'];
const deadlines: { label: string; value: DeadlineView }[] = [
  { label: 'All dates', value: 'all' },
  { label: 'Today', value: 'today' },
  { label: 'Overdue', value: 'overdue' },
  { label: 'Upcoming', value: 'upcoming' },
];

const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

export function TaskListScreen({
  bloc, state, authError, authBusy, email, onCreate, onEdit, onSignOut, onDismissAuthError,
}: Props) {
  const [filtersOpen, setFiltersOpen] = useState(false);

  const discoveryBloc = useMemo(() => new TaskDiscoveryBloc(), [bloc]);
  const discovery = useSyncExternalStore(discoveryBloc.subscribe, discoveryBloc.getSnapshot);
  const visibleTasks = useMemo(() => filterTaskDiscovery(
    state.visibleTasks, discovery.query, discovery.deadlineView, discovery.today
  ), [state.visibleTasks, discovery]);

  // Refresh date-sensitive views when the app resumes or crosses midnight.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', status => {
      if (status === 'active') discoveryBloc.dispatch({ type: 'REFRESH_DATE' });
    });
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') discoveryBloc.dispatch({ type: 'REFRESH_DATE' });
    }, 60000);
    return () => { subscription.remove(); clearInterval(timer); };
  }, [discoveryBloc]);

  const today = discovery.today;
  const total = state.tasks.length;
  const completed = state.tasks.filter(task => task.completed).length;
  const incomplete = total - completed;
  const overdue = state.tasks.filter(task => !task.completed && isOverdue(task.dueDate)).length;
  const dueToday = state.tasks.filter(task => !task.completed && task.dueDate === today).length;
  const percent = total ? Math.round(completed * 100 / total) : 0;
  const nextTask = state.tasks.filter(task => !task.completed)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.createdAt - b.createdAt)[0];

  const filterCount = Number(state.priorityFilter !== 'all') + Number(state.statusFilter !== 'all');
  const filtered = filterCount > 0 || discovery.deadlineView !== 'all' || discovery.query.trim().length > 0;
  const filterSummary = [
    state.statusFilter !== 'all' ? capitalize(state.statusFilter) : '',
    state.priorityFilter !== 'all' ? capitalize(state.priorityFilter) + ' priority' : '',
  ].filter(Boolean).join(' · ');

  const canWrite = state.source === 'server' && !state.loading && !state.busy && !authBusy;
  const dateLabel = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' });

  const resetAll = () => {
    discoveryBloc.dispatch({ type: 'RESET' });
    void bloc.dispatch({ type: 'SET_STATUS', status: 'all' });
    void bloc.dispatch({ type: 'SET_PRIORITY', priority: 'all' });
  };
  const resetSheetFilters = () => {
    void bloc.dispatch({ type: 'SET_STATUS', status: 'all' });
    void bloc.dispatch({ type: 'SET_PRIORITY', priority: 'all' });
  };
  const openTask = (id: string) => {
    Keyboard.dismiss();
    void bloc.dispatch({ type: 'CLEAR_ERROR' });
    onEdit(id);
  };
  const confirmDelete = (task: Task) => {
    Alert.alert('Delete task?', 'Delete "' + task.title + '" permanently?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => {
        void bloc.dispatch({ type: 'DELETE', id: task.id });
      }},
    ]);
  };
  const showFilters = () => { Keyboard.dismiss(); setFiltersOpen(true); };

  const listHeader = (
    <View>
      <View style={styles.titleRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.dateLabel}>{dateLabel}</Text>
          <Text style={styles.heading}>My tasks</Text>
        </View>
        {state.source === 'server' && !state.busy && !state.pendingWrites && (
          <View style={styles.synced}>
            <View style={styles.onlineDot} />
            <Text style={styles.syncedText}>Synced</Text>
          </View>
        )}
      </View>

      <View style={styles.hero}>
        <View style={styles.heroTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroLabel}>Task progress</Text>
            <View style={styles.heroValue}>
              <Text style={styles.heroCount}>{completed}</Text>
              <Text style={styles.heroTotal}> / {total} done</Text>
            </View>
          </View>
          <Text style={styles.percentage}>{percent}%</Text>
        </View>

        <View style={styles.progressTrack} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: percent }}>
          <View style={[styles.progressFill, { width: (percent + '%') as `${number}%` }]} />
        </View>

        <View style={styles.metrics}>
          <View style={styles.metric}>
            <Text style={styles.metricValue}>{incomplete}</Text>
            <Text style={styles.metricLabel}>Incomplete</Text>
          </View>
          <View style={[styles.metric, styles.metricBorder]}>
            <Text style={styles.metricValue}>{dueToday}</Text>
            <Text style={styles.metricLabel}>Due today</Text>
          </View>
          <View style={[styles.metric, styles.metricBorder]}>
            <Text style={[styles.metricValue, overdue > 0 && styles.overdueValue]}>{overdue}</Text>
            <Text style={styles.metricLabel}>Overdue</Text>
          </View>
        </View>
      </View>

      {!!nextTask && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={'Next due task: ' + nextTask.title}
          onPress={() => openTask(nextTask.id)}
          style={({ pressed }) => [styles.next, pressed && styles.pressed]}
        >
          <View style={styles.nextIcon}>
            <Ionicons name="time-outline" size={18} color={palette.forest} />
          </View>
          <View style={styles.nextBody}>
            <Text style={styles.nextLabel}>Next up · {formatDueDate(nextTask.dueDate)}</Text>
            <Text style={styles.nextTitle} numberOfLines={1}>{nextTask.title}</Text>
          </View>
          <Ionicons name="chevron-forward" size={19} color={palette.muted} />
        </Pressable>
      )}

      {state.source === 'cache' && (
        <View style={styles.notice}>
          <Ionicons name="cloud-offline-outline" size={18} color={palette.warning} />
          <Text style={styles.noticeText}>Showing saved tasks. Connect to make changes.</Text>
        </View>
      )}
      {state.busy && (
        <View style={styles.sync}>
          <ActivityIndicator size="small" color={palette.forest} />
          <Text style={styles.noticeText}>Syncing changes...</Text>
        </View>
      )}
      {!!(state.error || authError) && (
        <View style={styles.error}>
          <Text style={styles.errorText}>{state.error || authError}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Dismiss error" onPress={() => {
            void bloc.dispatch({ type: 'CLEAR_ERROR' });
            onDismissAuthError();
          }} style={styles.errorDismiss}>
            <Ionicons name="close-outline" size={22} color={palette.danger} />
          </Pressable>
        </View>
      )}

      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={20} color={palette.muted} />
          <TextInput
            accessibilityLabel="Search tasks"
            value={discovery.query}
            onChangeText={query => discoveryBloc.dispatch({ type: 'SET_QUERY', query })}
            placeholder="Search tasks"
            placeholderTextColor={palette.muted}
            autoCorrect={false}
            returnKeyType="search"
            style={styles.searchInput}
          />
          {discovery.query.length > 0 && (
            <Pressable
              onPress={() => discoveryBloc.dispatch({ type: 'SET_QUERY', query: '' })}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              hitSlop={6}
            >
              <Ionicons name="close-circle-outline" size={20} color={palette.muted} />
            </Pressable>
          )}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={'Status and priority filters' + (filterCount ? ', ' + filterCount + ' active' : '')}
          onPress={showFilters}
          style={({ pressed }) => [styles.filterButton, filterCount > 0 && styles.filterButtonActive, pressed && styles.pressed]}
        >
          <Ionicons name="options-outline" size={20} color={filterCount ? '#FFFFFF' : palette.forest} />
          <Text style={[styles.filterButtonText, filterCount > 0 && styles.activeFilterText]}>Filters{filterCount > 0 ? ' ' + filterCount : ''}</Text>
        </Pressable>
      </View>

      <View style={styles.deadlineRow}>
        {deadlines.map(option => {
          const selected = discovery.deadlineView === option.value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={option.label + ' deadline filter'}
              onPress={() => {
                Keyboard.dismiss();
                discoveryBloc.dispatch({ type: 'SET_DEADLINE', deadline: option.value });
              }}
              style={[styles.deadlineOption, selected && styles.deadlineSelected]}
            >
              <Text style={[styles.deadlineText, selected && styles.deadlineSelectedText]}>{option.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {filterSummary.length > 0 && (
        <View style={styles.summaryRow}>
          <Text style={styles.summaryText}>{filterSummary}</Text>
          <Pressable accessibilityRole="button" onPress={resetSheetFilters}><Text style={styles.reset}>Clear filters</Text></Pressable>
        </View>
      )}

      <View style={styles.listHead}>
        <Text style={styles.listTitle}>Tasks <Text style={styles.listCount}>({visibleTasks.length})</Text></Text>
        <View style={styles.sort}>
          <Ionicons name="calendar-outline" size={15} color={palette.muted} />
          <Text style={styles.sortLabel}>Earliest due first</Text>
        </View>
      </View>
    </View>
  );

  const empty = (
    <View style={styles.empty}>
      {state.loading ? <ActivityIndicator size="large" color={palette.forest} /> : <>
        <View style={styles.emptyIcon}>
          <Ionicons name={filtered ? 'search-outline' : 'clipboard-outline'} size={26} color={palette.forest} />
        </View>
        <Text style={styles.emptyTitle}>{filtered ? 'No matching tasks' : 'No tasks yet'}</Text>
        <Text style={styles.emptyText}>{filtered ? 'Adjust your search or filters.' : state.source === 'cache' ? 'Previously saved tasks will appear here.' : 'Add a task to start your schedule.'}</Text>
        {filtered && <Pressable accessibilityRole="button" onPress={resetAll}><Text style={styles.reset}>Reset all filters</Text></Pressable>}
      </>}
    </View>
  );

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.frame}>
        <View style={styles.appBar}>
          <View style={styles.account}>
            <BrandMark />
            <Text style={styles.email} numberOfLines={1}>{email}</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Sign out"
            disabled={authBusy || state.busy}
            onPress={onSignOut}
            style={({ pressed }) => [styles.signOut, pressed && styles.pressed]}
          >
            {authBusy ? <ActivityIndicator size="small" /> : <Ionicons name="log-out-outline" size={19} color={palette.forest} />}
            <Text style={styles.signOutText}>Sign out</Text>
          </Pressable>
        </View>

        <FlatList
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          data={visibleTasks}
          keyExtractor={item => item.id}
          ListHeaderComponent={listHeader}
          ListEmptyComponent={empty}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
          renderItem={({ item }) => (
            <TaskCard
              task={item}
              canWrite={canWrite}
              onEdit={() => openTask(item.id)}
              onToggle={() => void bloc.dispatch({ type: 'TOGGLE', id: item.id, completed: !item.completed })}
              onDelete={() => confirmDelete(item)}
            />
          )}
        />

        <View style={styles.footer}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="New task"
            disabled={!canWrite}
            onPress={() => { Keyboard.dismiss(); onCreate(); }}
            style={({ pressed }) => [styles.addButton, !canWrite && styles.disabledButton, pressed && styles.pressed]}
          >
            <Ionicons name="add" size={24} color={palette.accent} />
            <Text style={styles.addText}>New task</Text>
          </Pressable>
        </View>
      </View>

      <Modal transparent visible={filtersOpen} animationType="slide" onRequestClose={() => setFiltersOpen(false)}>
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setFiltersOpen(false)}
            accessibilityRole="button"
            accessibilityLabel="Close filters"
          />
          <SafeAreaView style={styles.sheet} edges={['bottom', 'left', 'right']}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHead}>
              <Text style={styles.sheetTitle}>Filter tasks</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Close filters" onPress={() => setFiltersOpen(false)} style={styles.sheetClose}>
                <Ionicons name="close" size={24} color={palette.ink} />
              </Pressable>
            </View>
            <ScrollView style={styles.sheetScroll} contentContainerStyle={styles.sheetContent} showsVerticalScrollIndicator={false}>
              <Text style={styles.sheetLabel}>Status</Text>
              <View style={styles.sheetOptions}>
                {statuses.map(item => {
                  const selected = state.statusFilter === item.value;
                  return (
                    <Pressable key={item.value} accessibilityRole="button" accessibilityState={{ selected }}
                      onPress={() => void bloc.dispatch({ type: 'SET_STATUS', status: item.value })}
                      style={[styles.sheetOption, selected && styles.sheetOptionSelected]}>
                      <Text style={[styles.sheetOptionText, selected && styles.sheetOptionSelectedText]}>{item.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text style={styles.sheetLabel}>Priority</Text>
              <View style={styles.sheetOptions}>
                {priorities.map(priority => {
                  const selected = state.priorityFilter === priority;
                  return (
                    <Pressable key={priority} accessibilityRole="button" accessibilityState={{ selected }}
                      onPress={() => void bloc.dispatch({ type: 'SET_PRIORITY', priority })}
                      style={[styles.sheetOption, selected && styles.sheetOptionSelected]}>
                      <Text style={[styles.sheetOptionText, selected && styles.sheetOptionSelectedText]}>{capitalize(priority)}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
            <View style={styles.sheetFooter}>
              <Pressable accessibilityRole="button" onPress={resetSheetFilters} style={styles.clearButton}>
                <Text style={styles.reset}>Clear</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => setFiltersOpen(false)} style={styles.showTasksButton}>
                <Text style={styles.addText}>Show {visibleTasks.length} tasks</Text>
              </Pressable>
            </View>
          </SafeAreaView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.canvas },
  frame: { flex: 1, width: '100%', maxWidth: 720, alignSelf: 'center' },
  appBar: { paddingHorizontal: 20, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  account: { flex: 1, minWidth: 0, gap: 4 },
  email: { color: palette.muted, fontSize: 11, marginLeft: 1 },
  signOut: { minHeight: 44, minWidth: 46, paddingHorizontal: 11, borderRadius: 14, borderWidth: 1, borderColor: palette.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, backgroundColor: palette.surface },
  signOutText: { color: palette.forest, fontSize: 12, fontWeight: '700' },
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 13, flexGrow: 1 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 13 },
  dateLabel: { fontSize: 12, color: palette.muted, fontWeight: '500', marginBottom: 3 },
  heading: { fontSize: 32, fontWeight: '800', letterSpacing: -1.4, color: palette.ink },
  synced: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: palette.accentSoft, borderRadius: 12, paddingHorizontal: 8, paddingVertical: 5 },
  onlineDot: { width: 7, height: 7, backgroundColor: '#4B8257', borderRadius: 4 },
  syncedText: { color: palette.forest, fontSize: 10, fontWeight: '700' },
  hero: { backgroundColor: palette.deep, borderRadius: 23, paddingHorizontal: 16, paddingVertical: 14, marginBottom: 12 },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: 'space-between' },
  heroLabel: { color: '#C4D6C9', fontSize: 12, fontWeight: '600' },
  heroValue: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', marginTop: 1 },
  heroCount: { color: '#FFFFFF', fontSize: 31, fontWeight: '800', letterSpacing: -1.2 },
  heroTotal: { color: '#C4D6C9', fontSize: 12 },
  percentage: { color: palette.accent, fontWeight: '800', fontSize: 27, letterSpacing: -0.6 },
  progressTrack: { height: 6, backgroundColor: '#37594D', borderRadius: 8, overflow: 'hidden', marginTop: 8, marginBottom: 12 },
  progressFill: { height: '100%', backgroundColor: palette.accent, borderRadius: 8 },
  metrics: { flexDirection: 'row', gap: 2 },
  metric: { flex: 1, alignItems: 'flex-start', paddingHorizontal: 9 },
  metricBorder: { borderLeftWidth: 1, borderLeftColor: '#37594D' },
  metricValue: { fontSize: 20, color: '#FFFFFF', fontWeight: '700' },
  overdueValue: { color: '#FFD2B5' },
  metricLabel: { color: '#C7D9CD', fontSize: 10, marginTop: 1 },
  next: { flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: palette.surface, borderColor: palette.line, borderWidth: 1, borderRadius: 15, padding: 9, marginBottom: 12 },
  nextIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.accentSoft },
  nextBody: { flex: 1, minWidth: 0 },
  nextLabel: { color: palette.muted, fontSize: 10, fontWeight: '600' },
  nextTitle: { color: palette.ink, fontSize: 13, marginTop: 2, fontWeight: '700' },
  notice: { backgroundColor: palette.warningSoft, borderRadius: 12, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  noticeText: { flex: 1, color: palette.muted, fontSize: 12, lineHeight: 18 },
  sync: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 10 },
  error: { backgroundColor: palette.dangerSoft, borderRadius: 12, padding: 10, marginBottom: 10, flexDirection: 'row', alignItems: 'center', gap: 8 },
  errorText: { flex: 1, color: palette.danger, fontSize: 13 },
  errorDismiss: { minHeight: 40, minWidth: 40, alignItems: 'center', justifyContent: 'center' },
  searchRow: { flexDirection: 'row', gap: 8, marginBottom: 10, alignItems: 'center' },
  searchBox: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 47, backgroundColor: palette.surface, borderRadius: 14, borderColor: palette.line, borderWidth: 1, paddingHorizontal: 12 },
  searchInput: { flex: 1, minWidth: 0, fontSize: 14, color: palette.ink, paddingVertical: 8 },
  filterButton: { minHeight: 47, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, backgroundColor: palette.surface, borderColor: palette.line, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12 },
  filterButtonActive: { backgroundColor: palette.forest, borderColor: palette.forest },
  filterButtonText: { color: palette.forest, fontWeight: '700', fontSize: 12 },
  activeFilterText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
  deadlineRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  deadlineOption: { flexGrow: 1, minWidth: 64, minHeight: 38, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.surface, borderColor: palette.line, borderWidth: 1, borderRadius: 11, paddingHorizontal: 7 },
  deadlineSelected: { backgroundColor: palette.forest, borderColor: palette.forest },
  deadlineText: { color: palette.muted, fontSize: 11, fontWeight: '600' },
  deadlineSelectedText: { color: '#FFFFFF', fontWeight: '700' },
  summaryRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 5 },
  summaryText: { flex: 1, color: palette.forest, fontSize: 12, fontWeight: '600' },
  reset: { color: palette.forest, fontSize: 13, fontWeight: '700', paddingVertical: 6 },
  listHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 2, marginBottom: 12 },
  listTitle: { color: palette.ink, fontSize: 19, fontWeight: '800' },
  listCount: { color: palette.muted, fontSize: 16, fontWeight: '600' },
  sort: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  sortLabel: { color: palette.muted, fontSize: 11 },
  empty: { alignItems: 'center', paddingHorizontal: 12, paddingVertical: 25, gap: 8 },
  emptyIcon: { width: 58, height: 58, backgroundColor: palette.accentSoft, borderRadius: 21, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  emptyTitle: { color: palette.ink, fontSize: 18, fontWeight: '800' },
  emptyText: { color: palette.muted, fontSize: 13, textAlign: 'center', lineHeight: 20 },
  footer: { backgroundColor: palette.canvas, paddingHorizontal: 20, paddingTop: 6, paddingBottom: 8, alignItems: 'flex-end' },
  addButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, minHeight: 52, paddingHorizontal: 22, borderRadius: 18, backgroundColor: palette.forest, shadowColor: palette.deep, shadowOpacity: 0.15, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 3 },
  addText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  disabledButton: { opacity: 0.45 },
  pressed: { opacity: 0.65 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(12, 30, 22, 0.48)', justifyContent: 'flex-end' },
  sheet: { width: '100%', maxWidth: 655, maxHeight: '90%', alignSelf: 'center', backgroundColor: palette.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 20, paddingBottom: 16 },
  sheetHandle: { width: 38, height: 4, borderRadius: 4, backgroundColor: palette.line, alignSelf: 'center', marginTop: 10, marginBottom: 14 },
  sheetHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 9 },
  sheetTitle: { color: palette.ink, fontSize: 24, fontWeight: '800', letterSpacing: -0.5 },
  sheetClose: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.canvas, borderRadius: 15 },
  sheetScroll: { flexGrow: 0, maxHeight: 320 },
  sheetContent: { gap: 10, paddingVertical: 10, paddingBottom: 19 },
  sheetLabel: { color: palette.ink, fontWeight: '700', fontSize: 14 },
  sheetOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 6 },
  sheetOption: { flexGrow: 1, minWidth: 65, minHeight: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.canvas, borderColor: palette.line, borderWidth: 1, borderRadius: 13, paddingHorizontal: 8 },
  sheetOptionSelected: { backgroundColor: palette.accentSoft, borderColor: palette.forest },
  sheetOptionText: { color: palette.muted, fontSize: 13, fontWeight: '600' },
  sheetOptionSelectedText: { color: palette.forest, fontWeight: '800' },
  sheetFooter: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 4 },
  clearButton: { minHeight: 50, minWidth: 76, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: palette.line, borderRadius: 15 },
  showTasksButton: { flex: 1, minHeight: 50, justifyContent: 'center', alignItems: 'center', backgroundColor: palette.forest, borderRadius: 15 },
});
