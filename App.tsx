import React, { useCallback, useEffect, useState } from 'react';
import { Alert, BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import Ionicons from '@expo/vector-icons/Ionicons';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Colors, MOCK, ThemeProvider, useC, useStyles } from './src/theme';
import { ALL_QUESTIONS, Level, Paper, QUESTION_BY_ID, Question, SourceFilter, TOPIC_BY_KEY, Topic, applyFilters, questionsOf } from './src/data/topics';
import { WordList } from './src/data/words';
import { Note } from './src/data/notes';
import { SessionItem, buildMixed, buildSession, itemsFromIds, prepare, withOrder } from './src/lib/session';
import { buildDaily, dueQuestions } from './src/lib/daily';
import { addTest, getData, recordAnswers, saveLive, useData } from './src/lib/store';
import HomeScreen from './src/screens/HomeScreen';
import TopicsScreen from './src/screens/TopicsScreen';
import TopicScreen, { PracticeFilter } from './src/screens/TopicScreen';
import PracticeScreen from './src/screens/PracticeScreen';
import TestsScreen, { CustomTest, CustomTestScreen, paperName } from './src/screens/TestsScreen';
import TestScreen, { TestConfig, TestOutcome } from './src/screens/TestScreen';
import ResultScreen, { scoreTest } from './src/screens/ResultScreen';
import LearnScreen, { NoteScreen, WordListScreen } from './src/screens/LearnScreen';
import ProgressScreen from './src/screens/ProgressScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import SearchScreen from './src/screens/SearchScreen';

type Route =
  | { name: 'topic'; topic: Topic }
  | { name: 'practice'; title: string; items: SessionItem[]; mixed?: boolean; key: number }
  | { name: 'custom' }
  | { name: 'test'; config: TestConfig; again: () => void; key: number }
  | { name: 'result'; config: TestConfig; outcome: TestOutcome; again: () => void }
  | { name: 'words'; list: WordList }
  | { name: 'note'; note: Note }
  | { name: 'settings' }
  | { name: 'search' };

const TABS = ['Home', 'Practice', 'Tests', 'Learn', 'Progress'] as const;
type Tab = (typeof TABS)[number];
const ICON = { Home: 'home', Practice: 'create', Tests: 'timer', Learn: 'book', Progress: 'stats-chart' } as const;

export default function App() {
  const mode = useData().settings.theme;
  return (
    <ThemeProvider mode={mode}>
      <SafeAreaProvider>
        <Main />
      </SafeAreaProvider>
    </ThemeProvider>
  );
}

function Main() {
  const c = useC();
  const st = useStyles(make);
  const [tab, setTab] = useState<Tab>('Home');
  const [stack, setStack] = useState<Route[]>([]);
  const route = stack[stack.length - 1] as Route | undefined;

  const push = (r: Route) => setStack((s) => [...s, r]);
  const pop = useCallback(() => setStack((s) => s.slice(0, -1)), []);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (route) {
        if (route.name === 'test') return false; // passes on to the test screen, which asks first
        pop();
        return true;
      }
      if (tab !== 'Home') {
        setTab('Home');
        return true;
      }
      return false; // let Android close the app
    });
    return () => sub.remove();
  }, [route, tab, pop]);

  const visible = (qs: Question[]) => {
    const flags = new Set(getData().flags);
    return flags.size ? qs.filter((q) => !flags.has(q.id)) : qs;
  };

  const practise = (title: string, items: SessionItem[], mixed = true) =>
    push({ name: 'practice', title, items, mixed, key: Date.now() });

  const startTopic = (topic: Topic, filter: PracticeFilter, level: Level, source: SourceFilter) => {
    const { stats } = getData();
    const pool = applyFilters(visible(questionsOf(topic.key)), level, source).filter((q) => {
      const s = stats[q.id];
      if (filter === 'new') return !s;
      if (filter === 'mistakes') return s && !s.last;
      return true;
    });
    practise(topic.name, buildSession(pool, filter === 'quick' ? 10 : undefined), false);
  };

  const startMistakes = () => {
    const { stats } = getData();
    practise('My mistakes', buildSession(visible(ALL_QUESTIONS.filter((q) => stats[q.id] && !stats[q.id].last))));
  };

  const startBookmarks = () =>
    practise('Bookmarks', buildSession(visible(getData().bookmarks.map((id) => QUESTION_BY_ID[id]).filter(Boolean))));

  const openTest = (config: TestConfig, again: () => void) => {
    if (!config.items.length) {
      Alert.alert('No questions match', 'Change the filters and try again.');
      return;
    }
    const start = () => setStack((s) => [...s.filter((r) => r.name !== 'result' && r.name !== 'custom'), { name: 'test', config, again, key: Date.now() }]);
    if (getData().live && !config.resume) {
      Alert.alert('Start a new test?', `Your unfinished test (${getData().live!.title}) will be discarded.`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Start new', onPress: start },
      ]);
    } else start();
  };

  const startPaper = (p: Paper) =>
    openTest(
      { title: paperName(p), paper: p.key, minutes: MOCK.minutes, minus: MOCK.minus, items: itemsFromIds(p.ids) },
      () => startPaper(p),
    );

  const startMock = (level: Level) =>
    openTest(
      {
        title: level ? `Mock test (${['', 'easy', 'medium', 'hard'][level]})` : 'Mixed mock test',
        minutes: MOCK.minutes,
        minus: MOCK.minus,
        items: buildMixed(applyFilters(visible(ALL_QUESTIONS), level, 'all'), MOCK.questions),
      },
      () => startMock(level),
    );

  const startCustom = (t: CustomTest) =>
    openTest(
      {
        title: 'Custom test',
        minutes: t.minutes,
        minus: t.minus,
        items: buildMixed(applyFilters(visible(ALL_QUESTIONS), t.level, t.source).filter((q) => t.topics.includes(q.topic)), t.count),
      },
      () => startCustom(t),
    );

  const resume = () => {
    const live = getData().live;
    if (!live) return;
    if (live.items.some((it) => !QUESTION_BY_ID[it.id])) {
      saveLive(null); // questions changed in an update
      Alert.alert('This test cannot be resumed', 'Some of its questions changed in an app update.');
      return;
    }
    const paper = live.paper;
    openTest(
      {
        title: live.title,
        paper,
        minutes: live.minutes,
        minus: live.minus,
        items: live.items.map((it) => withOrder(QUESTION_BY_ID[it.id], it.order)),
        resume: live,
      },
      () => (paper ? openTest({ title: live.title, paper, minutes: live.minutes, minus: live.minus, items: itemsFromIds(live.items.map((i) => i.id)) }, () => setStack([])) : startMock(0)),
    );
  };

  const finish = (config: TestConfig, again: () => void, outcome: TestOutcome) => {
    const { items, minus } = config;
    const { answers, seconds } = outcome;
    addTest({ date: Date.now(), ...scoreTest(items, answers, minus), seconds, title: config.title, paper: config.paper });
    recordAnswers(
      items.flatMap((it, i) => (answers[i] === null ? [] : [{ id: it.question.id, correct: answers[i] === it.correct }])),
    );
    setStack((s) => [...s.slice(0, -1), { name: 'result', config, outcome, again }]);
  };

  const openTopic = (topic: Topic) => push({ name: 'topic', topic });

  const renderRoute = (r: Route) => {
    switch (r.name) {
      case 'topic':
        return <TopicScreen topic={r.topic} onBack={pop} onStart={(f, l, s) => startTopic(r.topic, f, l, s)} />;
      case 'practice':
        return <PracticeScreen key={r.key} title={r.title} items={r.items} showTopic={r.mixed} onExit={pop} />;
      case 'custom':
        return <CustomTestScreen onBack={pop} onStart={startCustom} />;
      case 'test':
        return <TestScreen key={r.key} config={r.config} onSubmit={(o) => finish(r.config, r.again, o)} onExit={pop} />;
      case 'result':
        return (
          <ResultScreen
            title={r.config.title}
            items={r.config.items}
            minus={r.config.minus}
            {...r.outcome}
            onHome={pop}
            onRetry={r.again}
            retryLabel={r.config.paper ? 'Retake' : 'New test'}
          />
        );
      case 'words':
        return <WordListScreen list={r.list} onBack={pop} />;
      case 'note': {
        const topic = r.note.topic ? TOPIC_BY_KEY[r.note.topic] : undefined;
        return <NoteScreen note={r.note} onBack={pop} onPractice={topic ? () => openTopic(topic) : undefined} />;
      }
      case 'settings':
        return <SettingsScreen onBack={pop} />;
      case 'search':
        return (
          <SearchScreen
            onBack={pop}
            onQuestion={(q) => practise(TOPIC_BY_KEY[q.topic].name, [prepare(q)], false)}
          />
        );
    }
  };

  const renderTab = () => {
    switch (tab) {
      case 'Home':
        return (
          <HomeScreen
            onDaily={() => practise('Daily practice', buildDaily(getData()))}
            onRevision={() => practise('Revision', buildSession(dueQuestions(getData())))}
            onMistakes={startMistakes}
            onBookmarks={startBookmarks}
            onSearch={() => push({ name: 'search' })}
            onSettings={() => push({ name: 'settings' })}
            onTopic={openTopic}
            onResume={resume}
          />
        );
      case 'Practice':
        return <TopicsScreen onTopic={openTopic} />;
      case 'Tests':
        return (
          <TestsScreen
            onPaper={startPaper}
            onMock={startMock}
            onCustom={() => push({ name: 'custom' })}
            onResume={resume}
            onDiscard={() =>
              Alert.alert('Discard this test?', 'Your answers in it will be lost.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Discard', style: 'destructive', onPress: () => saveLive(null) },
              ])
            }
          />
        );
      case 'Learn':
        return <LearnScreen onList={(list) => push({ name: 'words', list })} onNote={(note) => push({ name: 'note', note })} />;
      case 'Progress':
        return <ProgressScreen onTopic={openTopic} />;
    }
  };

  return (
    <SafeAreaView style={st.root} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style={c.dark ? 'light' : 'dark'} />
      <View style={{ flex: 1 }}>{route ? renderRoute(route) : renderTab()}</View>
      {route ? null : (
        <View style={st.tabs}>
          {TABS.map((t) => (
            <Pressable key={t} onPress={() => setTab(t)} style={st.tab} accessibilityRole="tab" accessibilityLabel={t} accessibilityState={{ selected: tab === t }}>
              <Ionicons name={tab === t ? ICON[t] : `${ICON[t]}-outline`} size={22} color={tab === t ? c.primary : c.muted} />
              <Text style={[st.tabLabel, tab === t && { color: c.primary }]}>{t}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </SafeAreaView>
  );
}

const make = (c: Colors) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: c.bg },
    tabs: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: c.border, backgroundColor: c.card },
    tab: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 8, minHeight: 56 },
    tabLabel: { fontSize: 12, fontWeight: '700', color: c.muted, marginTop: 2 },
  });
