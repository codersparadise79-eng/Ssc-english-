import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors, useC, useStyles } from '../theme';
import { ALL_WORDS } from '../data/words';
import { DAILY_SIZE, dueQuestions, weakTopics } from '../lib/daily';
import { dayKey, dayNumber, streak, useData } from '../lib/store';
import { Topic } from '../data/topics';
import { daysToExam, weakRules } from '../lib/progress';
import { currentPlan, plansDone } from '../lib/plan';
import { Rule, fullName } from '../data/rules';
import { Button, Card, Muted, ProgressBar, Section, SpeakButton, Tap } from '../components/ui';
import { StarButton } from '../components/tools';

/** Lists that make a good word of the day (prepositions and roots do not). */
const DAILY_WORDS = ALL_WORDS.filter((x) => ['idioms', 'ows', 'hindu', 'foreign'].includes(x.list.key));

export default function HomeScreen({
  onDaily,
  onRevision,
  onMistakes,
  onSaved,
  onSpeed,
  onQuiz,
  onPlan,
  onRule,
  onSearch,
  onSettings,
  onTopic,
  onResume,
}: {
  onDaily: () => void;
  onRevision: () => void;
  onMistakes: () => void;
  onSaved: () => void;
  onSpeed: () => void;
  onQuiz: () => void;
  onPlan: () => void;
  onRule: (r: Rule) => void;
  onSearch: () => void;
  onSettings: () => void;
  onTopic: (t: Topic) => void;
  onResume: () => void;
}) {
  const c = useC();
  const st = useStyles(make);
  const data = useData();
  const today = data.days[dayKey()] ?? { q: 0, c: 0 };
  const goal = data.settings.goal;
  const days = streak(data.days);
  const due = useMemo(() => dueQuestions(data).length, [data]);
  const weak = useMemo(() => weakTopics(data).slice(0, 3), [data]);
  const mistakes = Object.values(data.stats).filter((s) => !s.last).length;
  const plan = currentPlan(data);
  const days2exam = daysToExam(data.settings.exam);
  const done = useMemo(() => (plan ? plansDone(data, plan) : 0), [data, plan]);
  const rules = useMemo(() => weakRules(data.stats).slice(0, 3), [data.stats]);
  const word = DAILY_WORDS.length ? DAILY_WORDS[(dayNumber() * 7919) % DAILY_WORDS.length] : null;

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
      <View style={st.top}>
        <Text style={st.title}>SSC English</Text>
        <View style={{ flexDirection: 'row', gap: 18 }}>
          <Pressable onPress={onSearch} hitSlop={10} accessibilityRole="button" accessibilityLabel="Search">
            <Ionicons name="search" size={24} color={c.primary} />
          </Pressable>
          <Pressable onPress={onSettings} hitSlop={10} accessibilityRole="button" accessibilityLabel="Settings">
            <Ionicons name="settings-outline" size={24} color={c.primary} />
          </Pressable>
        </View>
      </View>

      <Card style={{ marginTop: 14 }}>
        <View style={st.goalRow}>
          <Text style={st.goalNum}>
            {today.q}
            <Text style={st.goalOf}> of {goal} today</Text>
          </Text>
          <Text style={[st.streak, days > 0 && { color: c.warn }]}>{days > 0 ? `${days}-day streak` : 'Start a streak today'}</Text>
        </View>
        <ProgressBar value={today.q / goal} color={today.q >= goal ? c.good : c.primary} />
        <Muted style={{ marginTop: 8 }}>
          {today.q === 0
            ? 'No questions answered yet today.'
            : `${Math.round((today.c / today.q) * 100)}% correct today${today.q >= goal ? '. Goal reached!' : `, ${goal - today.q} to go.`}`}
        </Muted>
        <Button label={`Daily practice: ${DAILY_SIZE} questions`} onPress={onDaily} style={{ marginTop: 14 }} />
      </Card>

      {plan && days2exam !== null ? (
        <Tap onPress={onPlan} style={{ marginTop: 12 }} label={`Study plan, ${done} of ${plan.tasks.length} done today, ${days2exam} days to your exam`}>
          <View style={st.planRow}>
            <Text style={[st.cardTitle, { flex: 1 }]}>{done === plan.tasks.length ? "Today's plan is done" : "Today's plan"}</Text>
            <Text style={st.planDays}>{days2exam === 0 ? 'Exam today. All the best!' : days2exam === 1 ? 'Exam tomorrow' : `${days2exam} days to exam`}</Text>
          </View>
          <ProgressBar value={plan.tasks.length ? done / plan.tasks.length : 1} color={done === plan.tasks.length ? c.good : c.primary} />
          <Muted style={{ marginTop: 7 }}>
            {done} of {plan.tasks.length} tasks done
          </Muted>
        </Tap>
      ) : (
        <Tap onPress={onPlan} style={{ marginTop: 12 }}>
          <Text style={st.cardTitle}>Make a study plan</Text>
          <Muted style={{ marginTop: 2 }}>Enter your exam date to get a list of topics, papers and words for each day.</Muted>
        </Tap>
      )}

      {data.live ? (
        <Tap onPress={onResume} style={{ marginTop: 12 }}>
          <Text style={st.cardTitle}>Resume your test</Text>
          <Muted style={{ marginTop: 2 }}>
            {data.live.title} · {data.live.answers.filter((a) => a !== null).length} of {data.live.items.length} answered
          </Muted>
        </Tap>
      ) : null}

      <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
        <Tap onPress={onRevision} style={st.tile} label={`Revision, ${due} due`}>
          <Text style={[st.tileNum, { color: c.primary }]}>{due}</Text>
          <Text style={st.tileLabel}>Revision due</Text>
        </Tap>
        <Tap onPress={onMistakes} style={st.tile} label={`Mistakes, ${mistakes}`}>
          <Text style={[st.tileNum, { color: c.bad }]}>{mistakes}</Text>
          <Text style={st.tileLabel}>Mistakes</Text>
        </Tap>
        <Tap onPress={onSaved} style={st.tile} label={`Saved, ${data.bookmarks.length} questions`}>
          <Text style={[st.tileNum, { color: c.warn }]}>{data.bookmarks.length}</Text>
          <Text style={st.tileLabel}>Bookmarks</Text>
        </Tap>
      </View>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
        <Tap onPress={onSpeed} style={st.quick}>
          <Ionicons name="flash-outline" size={20} color={c.primary} />
          <Text style={st.cardTitle}>Speed round</Text>
        </Tap>
        <Tap onPress={onQuiz} style={st.quick}>
          <Ionicons name="help-circle-outline" size={21} color={c.primary} />
          <Text style={st.cardTitle}>Word quiz</Text>
        </Tap>
      </View>

      {word ? (
        <>
          <Section title="Word of the day" />
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={[st.word, { flexShrink: 1 }]}>{word.word.w}</Text>
              <SpeakButton text={word.word.w} />
              <StarButton id={word.word.id} />
            </View>
            {word.word.h ? <Text style={[st.meaning, { color: c.primary }]}>{word.word.h}</Text> : null}
            <Text style={st.meaning}>{word.word.m}</Text>
            {word.word.x ? <Muted style={{ marginTop: 6 }}>{word.word.x}</Muted> : null}
            <Muted style={{ marginTop: 8, fontSize: 12.5 }}>{word.list.name}</Muted>
          </Card>
        </>
      ) : null}

      {weak.length || rules.length ? (
        <>
          <Section title="Work on these" />
          {[
            ...weak.map((w) => ({ key: w.topic.key as string, name: w.topic.name, acc: w.acc, open: () => onTopic(w.topic) })),
            ...rules.map((r) => ({ key: `rule-${r.rule.key}`, name: `Rule: ${fullName(r.rule)}`, acc: r.right / r.total, open: () => onRule(r.rule) })),
          ].map((w) => (
            <Tap key={w.key} onPress={w.open} style={st.weak}>
              <Text style={[st.cardTitle, { flex: 1 }]}>{w.name}</Text>
              <Text style={{ color: w.acc < 0.5 ? c.bad : w.acc < 0.75 ? c.warn : c.good, fontWeight: '800', fontSize: 15 }}>{Math.round(w.acc * 100)}%</Text>
            </Tap>
          ))}
        </>
      ) : null}
    </ScrollView>
  );
}

const make = (c: Colors) =>
  StyleSheet.create({
    top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
    title: { fontSize: 26, fontWeight: '800', color: c.text },
    goalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 10 },
    goalNum: { fontSize: 28, fontWeight: '800', color: c.text },
    goalOf: { fontSize: 15, fontWeight: '500', color: c.muted },
    streak: { fontSize: 14, fontWeight: '700', color: c.muted, marginBottom: 4 },
    tile: { flex: 1, paddingVertical: 14, paddingHorizontal: 6, alignItems: 'center' },
    quick: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, paddingHorizontal: 8 },
    planRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
    planDays: { fontSize: 14, fontWeight: '700', color: c.primary },
    tileNum: { fontSize: 22, fontWeight: '800' },
    tileLabel: { fontSize: 13, color: c.muted, marginTop: 2 },
    cardTitle: { fontSize: 15.5, fontWeight: '700', color: c.text },
    word: { fontSize: 20, fontWeight: '800', color: c.text },
    meaning: { fontSize: 16, color: c.text, lineHeight: 23, marginTop: 4 },
    weak: { marginBottom: 8, flexDirection: 'row', alignItems: 'center', paddingVertical: 13 },
  });
