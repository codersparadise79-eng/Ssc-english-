import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors, useC, useStyles } from '../theme';
import { ALL_QUESTIONS, PAPERS } from '../data/topics';
import { ALL_WORDS } from '../data/words';
import { PlanTask, savePlan, setSettings, useData } from '../lib/store';
import { currentPlan, makePlan, plansDone, taskDone, taskText, workload } from '../lib/plan';
import { Button, Card, Chip, Header, Muted, ProgressBar, Section } from '../components/ui';
import ExamDate from '../components/ExamDate';

const ICON: Record<PlanTask['kind'], React.ComponentProps<typeof Ionicons>['name']> = {
  revise: 'refresh',
  topic: 'create-outline',
  rule: 'school-outline',
  words: 'albums-outline',
  paper: 'timer-outline',
  tier2: 'timer-outline',
};

export default function PlanScreen({ onBack, onTask }: { onBack: () => void; onTask: (t: PlanTask, left: number) => void }) {
  const c = useC();
  const st = useStyles(make);
  const data = useData();
  const w = useMemo(() => workload(data), [data]);
  const plan = currentPlan(data);
  const [editing, setEditing] = useState(!plan);

  const show = () => {
    // Today's list can still change while nothing on it has been done
    if (plan && !plan.tasks.some((t) => taskDone(data, t))) savePlan(makePlan(data));
    setEditing(false);
  };

  if (!w || !plan || editing) {
    return (
      <View style={{ flex: 1 }}>
        <Header title="Study plan" onBack={editing && plan ? show : onBack} />
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
          <Muted>
            Enter your exam date. Each day you get a short list of topics, words, papers and revision that covers the whole app by the exam. If you miss a day, the work is spread over the days left.
          </Muted>
          <Section title="Exam date" />
          <ExamDate shortcuts />
          <Section title="Tier 2" />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Chip label="Tier 1 only" on={!data.settings.tier2} onPress={() => setSettings({ tier2: false })} />
            <Chip label="Add Tier 2" on={data.settings.tier2} onPress={() => setSettings({ tier2: true })} />
          </View>
          <Muted style={{ marginTop: 6 }}>Adds one Tier 2 English test every Sunday.</Muted>
          {w && plan ? <Button label="Show my plan" onPress={show} style={{ marginTop: 24 }} /> : null}
        </ScrollView>
      </View>
    );
  }

  const done = plansDone(data, plan);
  const rows: [string, number, number][] = [
    ['Questions', ALL_QUESTIONS.length - w.unseen, ALL_QUESTIONS.length],
    ['CGL 2026 papers', PAPERS.length - w.papers, PAPERS.length],
    ['Words and phrases', ALL_WORDS.length - w.words, ALL_WORDS.length],
  ];

  return (
    <View style={{ flex: 1 }}>
      <Header
        title="Study plan"
        onBack={onBack}
        right={
          <Pressable onPress={() => setEditing(true)} hitSlop={12} accessibilityRole="button">
            <Text style={st.link}>Change</Text>
          </Pressable>
        }
      />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
          <Text style={st.big}>{w.days}</Text>
          <Text style={st.sub}>{w.days === 1 ? 'day to your exam' : 'days to your exam'}</Text>
        </View>

        <Section title="Today" right={<Muted>{done === plan.tasks.length ? 'All done' : `${done} of ${plan.tasks.length} done`}</Muted>} />
        {plan.tasks.map((t, i) => {
          const n = taskDone(data, t);
          const ok = n >= t.target;
          const text = taskText(t);
          return (
            <Pressable
              key={i}
              onPress={() => onTask(t, t.target - n)}
              disabled={ok}
              accessibilityRole="button"
              accessibilityLabel={`${text.title}, ${text.detail}${ok ? ', done' : ''}`}
              style={({ pressed }) => [st.task, pressed && { opacity: 0.8 }]}
            >
              <Ionicons name={ok ? 'checkmark-circle' : ICON[t.kind]} size={24} color={ok ? c.good : c.primary} />
              <View style={{ flex: 1 }}>
                <Text style={[st.name, ok && { color: c.muted }]}>{text.title}</Text>
                <Muted style={{ fontSize: 13.5 }}>{text.detail}</Muted>
                {n > 0 && !ok ? (
                  <View style={{ marginTop: 7 }}>
                    <ProgressBar value={n / t.target} />
                  </View>
                ) : null}
              </View>
              {ok ? null : <Ionicons name="chevron-forward" size={20} color={c.muted} />}
            </Pressable>
          );
        })}
        {done === plan.tasks.length ? <Muted style={{ marginTop: 4 }}>That is all for today. You get a new list tomorrow.</Muted> : null}

        <Section title="Covered so far" />
        <Card style={{ gap: 14 }}>
          {rows.map(([label, a, b]) => (
            <View key={label}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 7 }}>
                <Text style={st.name}>{label}</Text>
                <Muted>
                  {a.toLocaleString('en-IN')} of {b.toLocaleString('en-IN')}
                </Muted>
              </View>
              <ProgressBar value={a / b} />
            </View>
          ))}
        </Card>
        <Muted style={{ marginTop: 12 }}>
          {w.final
            ? 'Last week: full papers, revision and only a few new questions.'
            : w.need > w.perDay
              ? `There is not enough time for every question at ${w.perDay} a day. The plan takes all topics in turn and gives more time to your weak ones.`
              : `At ${w.perDay} new questions a day you will finish every question before the exam. The last week is kept for papers and revision.`}
        </Muted>
      </ScrollView>
    </View>
  );
}

const make = (c: Colors) =>
  StyleSheet.create({
    big: { fontSize: 40, fontWeight: '800', color: c.primary },
    sub: { fontSize: 16, fontWeight: '600', color: c.text },
    link: { fontSize: 15, fontWeight: '700', color: c.primary },
    name: { fontSize: 16, fontWeight: '700', color: c.text },
    task: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      backgroundColor: c.card,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.border,
      padding: 14,
      marginBottom: 8,
    },
  });
