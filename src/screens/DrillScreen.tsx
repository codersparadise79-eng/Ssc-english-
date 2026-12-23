import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Colors, useC, useStyles } from '../theme';
import { DRILLS, DRILL_BY_KEY, DrillItem } from '../lib/drills';
import { saveSpeed, useData } from '../lib/store';
import { Button, Card, Chip, Header, Muted, OptionButton, OptionState, ProgressBar, Section, Stat } from '../components/ui';

const TIMES = [60, 120, 180];
type Answer = { item: DrillItem; picked: number };

/** One-minute exercises on the basics. Every correct answer is a point; the best score is kept for each time. */
export default function DrillScreen({ onBack }: { onBack: () => void }) {
  const c = useC();
  const st = useStyles(make);
  const { speed } = useData();
  const [on, setOn] = useState<string[]>(['pos', 'opp', 'shift']);
  const [seconds, setSeconds] = useState(60);
  const [run, setRun] = useState(false);
  const [result, setResult] = useState<{ answers: Answer[]; best: boolean } | null>(null);
  const best = speed[`drill-${seconds}`];

  const done = (answers: Answer[]) => {
    const score = answers.filter((a) => a.picked === a.item.correct).length;
    setRun(false);
    setResult({ answers, best: saveSpeed(`drill-${seconds}`, score) });
  };

  if (run) return <Run keys={on} seconds={seconds} onDone={done} onExit={() => setRun(false)} />;

  const wrong = result?.answers.filter((a) => a.picked !== a.item.correct) ?? [];
  const score = (result?.answers.length ?? 0) - wrong.length;

  return (
    <View style={{ flex: 1 }}>
      <Header title="Quick drills" onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
        {result ? (
          <Card style={{ alignItems: 'center' }}>
            <Text style={st.big}>{score}</Text>
            <Muted>{result.best ? 'correct. New best score!' : 'correct'}</Muted>
            <View style={{ flexDirection: 'row', marginTop: 14, alignSelf: 'stretch' }}>
              <Stat n={result.answers.length} label="Answered" />
              <Stat n={wrong.length} label="Wrong" color={c.bad} />
              <Stat n={score ? `${(seconds / score).toFixed(1)}s` : '–'} label="Per correct answer" />
            </View>
          </Card>
        ) : (
          <Muted>Answer as many as you can before the time runs out. Two or three rounds a day make letters and squares automatic, and that saves time in every paper.</Muted>
        )}
        {wrong.length ? (
          <>
            <Section title="Look at these again" />
            {wrong.map((a, i) => (
              <Card key={i} style={{ marginBottom: 8, paddingVertical: 12 }}>
                <Muted style={{ fontSize: 13 }}>{a.item.ask}</Muted>
                <Text style={st.line}>
                  {a.item.prompt === '?' ? '' : `${a.item.prompt} → `}
                  <Text style={{ color: c.good }}>{a.item.options[a.item.correct]}</Text>
                </Text>
                <Muted style={{ marginTop: 2 }}>{a.item.why}</Muted>
              </Card>
            ))}
          </>
        ) : null}
        <Section
          title="Exercises"
          right={
            <Text style={st.link} onPress={() => setOn(on.length === DRILLS.length ? ['pos'] : DRILLS.map((d) => d.key))} accessibilityRole="button">
              {on.length === DRILLS.length ? 'Clear' : 'Select all'}
            </Text>
          }
        />
        <View style={st.wrap}>
          {DRILLS.map((d) => (
            <Chip key={d.key} label={d.name} on={on.includes(d.key)} onPress={() => setOn((v) => (v.includes(d.key) ? v.filter((k) => k !== d.key) : [...v, d.key]))} />
          ))}
        </View>
        <Section title="Time" />
        <View style={st.wrap}>
          {TIMES.map((t) => (
            <Chip key={t} label={`${t / 60} min`} on={seconds === t} onPress={() => setSeconds(t)} />
          ))}
        </View>
        <Muted style={{ marginTop: 8 }}>{best ? `Your best in ${seconds / 60} min: ${best} correct` : 'No score yet for this time.'}</Muted>
      </ScrollView>
      <View style={st.footer}>
        <Button label={!on.length ? 'Choose an exercise' : result ? 'Play again' : 'Start'} disabled={!on.length} onPress={() => setRun(true)} />
      </View>
    </View>
  );
}

function Run({ keys, seconds, onDone, onExit }: { keys: string[]; seconds: number; onDone: (a: Answer[]) => void; onExit: () => void }) {
  const c = useC();
  const st = useStyles(make);
  const next = () => DRILL_BY_KEY[keys[Math.floor(Math.random() * keys.length)]].make();
  const end = useRef(Date.now() + seconds * 1000);
  const answers = useRef<Answer[]>([]);
  const finished = useRef(false);
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [now, setNow] = useState(Date.now());
  const [item, setItem] = useState<DrillItem>(next);
  const [choice, setChoice] = useState<number | null>(null);
  const left = Math.max(0, end.current - now);
  const secs = Math.ceil(left / 1000);

  const stop = () => {
    if (finished.current) return;
    finished.current = true;
    onDone(answers.current);
  };

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 200);
    return () => {
      clearInterval(t);
      clearTimeout(wait.current);
    };
  }, []);
  useEffect(() => {
    if (left === 0) stop();
  });

  const pick = (i: number) => {
    if (choice !== null || finished.current) return;
    answers.current.push({ item, picked: i });
    setChoice(i);
    wait.current = setTimeout(
      () => {
        setChoice(null);
        setItem(next());
      },
      i === item.correct ? 200 : 1100,
    );
  };
  const state = (i: number): OptionState => (choice === null ? 'idle' : i === item.correct ? 'correct' : i === choice ? 'wrong' : 'dim');
  const score = answers.current.filter((a) => a.picked === a.item.correct).length;

  return (
    <View style={{ flex: 1 }}>
      <Header title={`${score} correct`} onBack={onExit} right={<Text style={[st.clock, secs <= 10 && { color: c.bad }]}>{secs}s</Text>} />
      <ProgressBar value={left / (seconds * 1000)} color={secs <= 10 ? c.bad : c.primary} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
        <Card style={{ alignItems: 'center', paddingVertical: 24 }}>
          <Muted style={{ textAlign: 'center' }}>{item.ask}</Muted>
          {item.prompt === '?' ? null : <Text style={st.prompt}>{item.prompt}</Text>}
        </Card>
        {item.options.map((o, i) => (
          <OptionButton key={i} label={o} index={i} state={state(i)} onPress={choice === null ? () => pick(i) : undefined} />
        ))}
      </ScrollView>
      <View style={st.footer}>
        <Button label="Stop" kind="secondary" onPress={stop} />
      </View>
    </View>
  );
}

const make = (c: Colors) =>
  StyleSheet.create({
    big: { fontSize: 48, fontWeight: '800', color: c.text },
    prompt: { fontSize: 34, fontWeight: '800', color: c.text, marginTop: 10, textAlign: 'center' },
    line: { fontSize: 17, fontWeight: '700', color: c.text, marginTop: 3 },
    wrap: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
    link: { fontSize: 14, fontWeight: '700', color: c.primary },
    clock: { fontSize: 20, fontWeight: '800', color: c.primary, fontVariant: ['tabular-nums'] },
    footer: { padding: 12, borderTopWidth: 1, borderTopColor: c.border, backgroundColor: c.card },
  });
