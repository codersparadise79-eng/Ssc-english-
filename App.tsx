import React, { useEffect, useState } from 'react';
import { Alert, BackHandler, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { C, MOCK } from './src/theme';
import { ALL_QUESTIONS, Level, QUESTION_BY_ID, SourceFilter, Topic, applyFilters, questionsOf } from './src/data/topics';
import { SessionItem, buildMixed, buildSession } from './src/lib/session';
import { addTest, recordAnswers, useData } from './src/lib/store';
import HomeScreen from './src/screens/HomeScreen';
import TopicScreen, { PracticeFilter } from './src/screens/TopicScreen';
import PracticeScreen from './src/screens/PracticeScreen';
import TestScreen from './src/screens/TestScreen';
import ResultScreen, { scoreTest } from './src/screens/ResultScreen';
import ProgressScreen from './src/screens/ProgressScreen';

type Route =
  | { name: 'home' }
  | { name: 'topic'; topic: Topic }
  | { name: 'practice'; title: string; items: SessionItem[]; mixed?: boolean; key: number }
  | { name: 'test'; items: SessionItem[]; key: number }
  | { name: 'result'; items: SessionItem[]; answers: (number | null)[]; seconds: number }
  | { name: 'progress' };

export default function App() {
  const data = useData();
  const [stack, setStack] = useState<Route[]>([{ name: 'home' }]);
  const route = stack[stack.length - 1];

  const push = (r: Route) => setStack((s) => [...s, r]);
  const pop = () => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s));
  const home = () => setStack([{ name: 'home' }]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length <= 1) return false; // let Android close the app
      if (route.name === 'test') {
        Alert.alert('Quit test?', 'Your answers in this test will not be saved.', [
          { text: 'Continue test', style: 'cancel' },
          { text: 'Quit', style: 'destructive', onPress: home },
        ]);
        return true;
      }
      if (route.name === 'result') {
        home();
        return true;
      }
      pop();
      return true;
    });
    return () => sub.remove();
  }, [stack, route.name]);

  const startTopic = (topic: Topic, filter: PracticeFilter, level: Level, source: SourceFilter) => {
    const pool = applyFilters(questionsOf(topic.key), level, source).filter((q) => {
      const st = data.stats[q.id];
      if (filter === 'new') return !st;
      if (filter === 'mistakes') return st && !st.last;
      return true;
    });
    push({
      name: 'practice',
      title: topic.name,
      items: buildSession(pool, filter === 'quick' ? 10 : undefined),
      key: Date.now(),
    });
  };

  const startMistakes = () => {
    const pool = ALL_QUESTIONS.filter((q) => data.stats[q.id] && !data.stats[q.id].last);
    push({ name: 'practice', title: 'My Mistakes', items: buildSession(pool), mixed: true, key: Date.now() });
  };

  const startBookmarks = () => {
    const pool = data.bookmarks.map((id) => QUESTION_BY_ID[id]).filter(Boolean);
    push({ name: 'practice', title: 'Bookmarks', items: buildSession(pool), mixed: true, key: Date.now() });
  };

  const [lastMockLevel, setLastMockLevel] = useState<Level>(0);
  const startMock = (level: Level = lastMockLevel) => {
    setLastMockLevel(level);
    const items = buildMixed(applyFilters(ALL_QUESTIONS, level, 'all'), MOCK.questions);
    setStack([{ name: 'home' }, { name: 'test', items, key: Date.now() }]);
  };

  const finishMock = (items: SessionItem[], answers: (number | null)[], seconds: number) => {
    const r = scoreTest(items, answers);
    addTest({ date: Date.now(), score: r.score, max: r.max, correct: r.correct, wrong: r.wrong, skipped: r.skipped, seconds });
    recordAnswers(
      items.flatMap((it, i) => (answers[i] === null ? [] : [{ id: it.question.id, correct: answers[i] === it.correct }])),
    );
    setStack([{ name: 'home' }, { name: 'result', items, answers, seconds }]);
  };

  let screen: React.ReactNode;
  switch (route.name) {
    case 'home':
      screen = (
        <HomeScreen
          onTopic={(topic) => push({ name: 'topic', topic })}
          onMock={startMock}
          onMistakes={startMistakes}
          onBookmarks={startBookmarks}
          onProgress={() => push({ name: 'progress' })}
        />
      );
      break;
    case 'topic':
      screen = <TopicScreen topic={route.topic} onBack={pop} onStart={(f, l, s) => startTopic(route.topic, f, l, s)} />;
      break;
    case 'practice':
      screen = <PracticeScreen key={route.key} title={route.title} items={route.items} showTopic={route.mixed} onExit={pop} />;
      break;
    case 'test':
      screen = (
        <TestScreen
          key={route.key}
          items={route.items}
          onSubmit={(answers, seconds) => finishMock(route.items, answers, seconds)}
          onQuit={home}
        />
      );
      break;
    case 'result':
      screen = (
        <ResultScreen items={route.items} answers={route.answers} seconds={route.seconds} onHome={home} onRetry={() => startMock()} />
      );
      break;
    case 'progress':
      screen = <ProgressScreen onBack={pop} />;
      break;
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.root} edges={['top', 'bottom', 'left', 'right']}>
        <StatusBar style="dark" />
        {screen}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
});
