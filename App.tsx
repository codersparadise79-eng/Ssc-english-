import React, { useCallback, useEffect, useState } from 'react';
import { Alert, AppState, BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import Ionicons from '@expo/vector-icons/Ionicons';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Colors, MOCK, TIER2, ThemeProvider, useC, useStyles } from './src/theme';
import { ALL_QUESTIONS, Level, PAPERS, Paper, QUESTION_BY_ID, Question, SourceFilter, TOPIC_BY_KEY, Topic, applyFilters, questionsOf } from './src/data/topics';
import { WORD_LISTS, Word, WordList } from './src/data/words';
import { PATTERN_BY_KEY, Pattern, questionsOfPattern } from './src/data/patterns';
import { Note } from './src/data/notes';
import { SessionItem, buildMixed, buildSession, buildTier2, itemsFromIds, paceMinutes, prepare, withOrder } from './src/lib/session';
import { buildDaily, dueQuestions } from './src/lib/daily';
import { TIER2_TITLE, currentPlan, makePlan, newOf, papersDone } from './src/lib/plan';
import { PlanTask, TestRecord, addTest, getData, loadReview, recordAnswers, saveLive, savePlan, useData } from './src/lib/store';
import { syncReminder } from './src/lib/reminder';
import HomeScreen from './src/screens/HomeScreen';
import TopicsScreen from './src/screens/TopicsScreen';
import TopicScreen, { PracticeFilter } from './src/screens/TopicScreen';
import PracticeScreen from './src/screens/PracticeScreen';
import TestsScreen, { CustomTest, CustomTestScreen, customPool, paperName, paperRules } from './src/screens/TestsScreen';
import TestScreen, { TestConfig, TestOutcome } from './src/screens/TestScreen';
import ResultScreen, { scoreTest } from './src/screens/ResultScreen';
import PatternsScreen, { PatternScreen } from './src/screens/PatternsScreen';
import PlanScreen from './src/screens/PlanScreen';
import LearnScreen, { buildDeck, CardsScreen, NoteScreen, WordFormScreen, WordListScreen } from './src/screens/LearnScreen';
import QuizScreen from './src/screens/QuizScreen';
import DrillScreen from './src/screens/DrillScreen';
import SpeedScreen from './src/screens/SpeedScreen';
import SavedScreen from './src/screens/SavedScreen';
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
  | { name: 'word'; word?: Word }
  | { name: 'cards'; title: string; deck: Word[] }
  | { name: 'quiz'; list?: WordList }
  | { name: 'drill' }
  | { name: 'patterns' }
  | { name: 'pattern'; pattern: Pattern }
  | { name: 'plan' }
  | { name: 'speed' }
  | { name: 'saved' }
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
    syncReminder(getData().settings.remind).catch(() => {});
  }, []);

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

  // A new plan each day, and whenever the exam date changes
  const all = useData();
  const { exam } = all.settings;
  const planned = currentPlan(all) !== null;
  useEffect(() => {
    const refresh = () => {
      const d = getData();
      if (!currentPlan(d)) {
        const plan = makePlan(d);
        if (plan || d.plan) savePlan(plan);
      }
    };
    refresh();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') refresh();
    });
    return () => sub.remove();
  }, [exam, planned]);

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

  /** A timed test on a given set of questions, at the pace of the exam. */
  const startPoolTest = (title: string, qs: Question[], count: number) => {
    const items = buildSession(visible(qs), count);
    openTest({ title, minutes: paceMinutes(items.length), minus: MOCK.minus, items }, () => startPoolTest(title, qs, count));
  };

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
      { title: paperName(p), paper: p.key, ...paperRules(p), items: itemsFromIds(p.ids) },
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

  const startTier2 = () =>
    openTest({ title: TIER2_TITLE, minutes: TIER2.minutes, plus: TIER2.plus, minus: TIER2.minus, items: buildTier2(visible(ALL_QUESTIONS), TIER2.questions) }, startTier2);

  const startCustom = (t: CustomTest) => {
    const pool = customPool(t, getData());
    openTest(
      {
        title: 'Custom test',
        minutes: t.minutes,
        plus: t.plus,
        minus: t.minus,
        // A small personal set is used as it is; from the whole bank the topics are balanced
        items: t.from === 'all' || t.from === 'new' ? buildMixed(pool, t.count) : buildSession(pool, t.count),
      },
      () => startCustom(t),
    );
  };

  const resume = () => {
    const live = getData().live;
    if (!live) return;
    if (live.items.some((it) => !QUESTION_BY_ID[it.id])) {
      saveLive(null); // questions changed in an update
      Alert.alert('This test cannot be resumed', 'Some of its questions changed in an app update.');
      return;
    }
    const ids = live.items.map((i) => i.id);
    const { title, paper, minutes, minus, plus } = live;
    openTest(
      {
        title,
        paper,
        minutes,
        minus,
        plus,
        items: live.items.map((it) => withOrder(QUESTION_BY_ID[it.id], it.order)),
        resume: live,
        same: true,
      },
      () => retake({ title, paper, minutes, minus, plus }, ids),
    );
  };

  /** Starts a test again with the same questions. */
  const retake = (t: { title: string; paper?: string; minutes: number; minus: number; plus?: number }, ids: string[]) =>
    openTest({ ...t, items: itemsFromIds(ids), same: true }, () => retake(t, ids));

  /** Opens the result of an earlier test. */
  const openResult = (t: TestRecord) => {
    const r = loadReview(t.date);
    if (!r || r.items.some((it) => !QUESTION_BY_ID[it.id])) {
      Alert.alert('Answers not available', 'The answers of this test are not on this phone any more. Only the score was kept.');
      return;
    }
    const base = { title: t.title ?? 'Mock test', paper: t.paper, minutes: r.minutes, minus: r.minus, plus: r.plus };
    push({
      name: 'result',
      config: { ...base, items: r.items.map((it) => withOrder(QUESTION_BY_ID[it.id], it.order)), same: true },
      outcome: { answers: r.answers, seconds: r.seconds, times: r.times },
      again: () => retake(base, r.items.map((i) => i.id)),
    });
  };

  const finish = (config: TestConfig, again: () => void, outcome: TestOutcome) => {
    const { items, minus, plus, minutes } = config;
    const { answers, seconds, times } = outcome;
    addTest(
      { date: Date.now(), ...scoreTest(items, answers, minus, plus), seconds, title: config.title, paper: config.paper },
      { items: items.map((it) => ({ id: it.question.id, order: it.order })), answers, times, seconds, minutes, minus, plus },
    );
    recordAnswers(
      items.flatMap((it, i) => (answers[i] === null ? [] : [{ id: it.question.id, correct: answers[i] === it.correct }])),
    );
    setStack((s) => [...s.slice(0, -1), { name: 'result', config, outcome, again }]);
  };

  const openTopic = (topic: Topic) => push({ name: 'topic', topic });
  const openQuestion = (q: Question) => practise(TOPIC_BY_KEY[q.topic].name, [prepare(q)], false);
  const openCards = (title: string, deck: Word[]) => push({ name: 'cards', title, deck });
  const openQuiz = (list?: WordList) => push({ name: 'quiz', list });
  const openNote = (note: Note) => push({ name: 'note', note });
  const openPattern = (pattern: Pattern) => push({ name: 'pattern', pattern });
  const practisePool = (title: string, qs: Question[]) => practise(title, buildSession(visible(qs)));

  /** Starts a task of the study plan with what is left of it. */
  const startTask = (t: PlanTask, left: number) => {
    const d = getData();
    switch (t.kind) {
      case 'revise':
        return practise('Revision', buildSession(dueQuestions(d), left));
      case 'topic': {
        const topic = TOPIC_BY_KEY[t.key as Topic['key']];
        return practise(topic.name, buildSession(newOf(d, topic.key), left), false);
      }
      case 'pattern': {
        const pattern = PATTERN_BY_KEY[t.key!];
        if (!pattern) return;
        // Wrong and new questions first
        const qs = visible(questionsOfPattern(pattern.key));
        const first = qs.filter((q) => !d.stats[q.id]?.last);
        return practise(pattern.name, buildSession(first.length >= left ? first : qs, left));
      }
      case 'words': {
        const list = WORD_LISTS.find((l) => l.key === t.key);
        if (list) openCards(list.name, buildDeck(list.items, d.words, left));
        return;
      }
      case 'paper': {
        const done = papersDone(d);
        const next = PAPERS.find((p) => !done.has(p.key));
        if (next) startPaper(next);
        return;
      }
      case 'tier2':
        return startTier2();
    }
  };

  const renderRoute = (r: Route) => {
    switch (r.name) {
      case 'topic':
        return <TopicScreen topic={r.topic} onBack={pop} onStart={(f, l, s) => startTopic(r.topic, f, l, s)} onTest={(qs, n) => startPoolTest(`${r.topic.name} test`, qs, n)} onNote={openNote} onPattern={openPattern} />;
      case 'practice':
        return (
          <PracticeScreen
            key={r.key}
            title={r.title}
            items={r.items}
            showTopic={r.mixed}
            onExit={pop}
            onRetry={(wrong) => setStack((s) => [...s.slice(0, -1), { ...r, items: wrong.map((it) => prepare(it.question)), key: Date.now() }])}
          />
        );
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
            plus={r.config.plus}
            onPattern={openPattern}
            {...r.outcome}
            onHome={pop}
            onRetry={r.again}
            retryLabel={r.config.paper || r.config.same ? 'Retake' : 'New test'}
            fromBookmarks={r.config.title.startsWith('Bookmarks')}
          />
        );
      case 'words':
        return <WordListScreen list={r.list} onBack={pop} onCards={openCards} onQuiz={openQuiz} onEdit={(word) => push({ name: 'word', word })} />;
      case 'word':
        return <WordFormScreen word={r.word} onBack={pop} />;
      case 'cards':
        return <CardsScreen title={r.title} deck={r.deck} onExit={pop} />;
      case 'quiz':
        return <QuizScreen list={r.list} onBack={pop} />;
      case 'drill':
        return <DrillScreen onBack={pop} />;
      case 'patterns':
        return <PatternsScreen onBack={pop} onPattern={openPattern} />;
      case 'pattern':
        return <PatternScreen pattern={r.pattern} onBack={pop} onPractise={practisePool} onTest={startPoolTest} onNote={openNote} />;
      case 'plan':
        return <PlanScreen onBack={pop} onTask={startTask} />;
      case 'speed':
        return <SpeedScreen onBack={pop} onReview={(wrong) => practise('Speed round', wrong.map((it) => prepare(it.question)))} />;
      case 'saved':
        return (
          <SavedScreen
            onBack={pop}
            onPractise={(title, qs) => practise(title, buildSession(qs))}
            onTest={startPoolTest}
            onQuestion={openQuestion}
            onCards={openCards}
            onQuiz={openQuiz}
          />
        );
      case 'note': {
        const topic = r.note.topic ? TOPIC_BY_KEY[r.note.topic] : undefined;
        return <NoteScreen note={r.note} onBack={pop} onPractice={topic ? () => openTopic(topic) : undefined} />;
      }
      case 'settings':
        return <SettingsScreen onBack={pop} />;
      case 'search':
        return <SearchScreen onBack={pop} onQuestion={openQuestion} />;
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
            onSaved={() => push({ name: 'saved' })}
            onSpeed={() => push({ name: 'speed' })}
            onDrill={() => push({ name: 'drill' })}
            onPlan={() => push({ name: 'plan' })}
            onPattern={openPattern}
            onNote={openNote}
            onSearch={() => push({ name: 'search' })}
            onSettings={() => push({ name: 'settings' })}
            onTopic={openTopic}
            onResume={resume}
          />
        );
      case 'Practice':
        return <TopicsScreen onTopic={openTopic} onPatterns={() => push({ name: 'patterns' })} />;
      case 'Tests':
        return (
          <TestsScreen
            onPaper={startPaper}
            onMock={startMock}
            onCustom={() => push({ name: 'custom' })}
            onTier2={startTier2}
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
        return <LearnScreen onList={(list) => push({ name: 'words', list })} onNote={openNote} onQuiz={() => openQuiz()} onDrill={() => push({ name: 'drill' })} />;
      case 'Progress':
        return <ProgressScreen onTopic={openTopic} onTest={openResult} />;
    }
  };

  return (
    <SafeAreaView style={st.root} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style={c.dark ? 'light' : 'dark'} />
      <View style={{ flex: 1 }}>
        {/* Pages below the top one stay in place, so they keep their scroll position and filters */}
        <Layer top={!route}>{renderTab()}</Layer>
        {stack.map((r, i) => (
          <Layer key={`${i}-${r.name}`} top={i === stack.length - 1}>
            {renderRoute(r)}
          </Layer>
        ))}
      </View>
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

function Layer({ top, children }: { top: boolean; children: React.ReactNode }) {
  return (
    <View
      style={[StyleSheet.absoluteFill, !top && { opacity: 0 }]}
      pointerEvents={top ? 'auto' : 'none'}
      accessibilityElementsHidden={!top}
      importantForAccessibility={top ? 'auto' : 'no-hide-descendants'}
    >
      {children}
    </View>
  );
}

const make = (c: Colors) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: c.bg },
    tabs: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: c.border, backgroundColor: c.card },
    tab: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 8, minHeight: 56 },
    tabLabel: { fontSize: 12, fontWeight: '700', color: c.muted, marginTop: 2 },
  });
