import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Colors, useC, useStyles } from '../theme';
import { ALL_QUESTIONS, TopicKey } from '../data/topics';
import { SessionItem, prepare, shuffle } from '../lib/session';
import { recordAnswers, saveSpeed, useData } from '../lib/store';
import { Button, Card, Chip, Header, Muted, OptionState, Options, ProgressBar, QuestionBlock, Section, Stat } from '../components/ui';

/** Topics that can be answered quickly. */
const TOPICS: { name: string; keys: TopicKey[] }[] = [
  { name: 'Mixed', keys: ['ana_word', 'ana_num', 'ana_let', 'odd_word', 'odd_num', 'odd_let', 'ser_num', 'ser_let', 'cod_let', 'mat'] },
  { name: 'Analogy', keys: ['ana_word', 'ana_num', 'ana_let'] },
  { name: 'Odd one out', keys: ['odd_word', 'odd_num', 'odd_let'] },
  { name: 'Series', keys: ['ser_num', 'ser_let'] },
  { name: 'Coding', keys: ['cod_let', 'cod_num'] },
  { name: 'Signs', keys: ['mat'] },
  { name: 'Mirror images', keys: ['mir'] },
];
const TIMES = [180, 300, 600];

type Done = { items: SessionItem[]; picked: number[] };

/** As many correct answers as possible before the time runs out. */
export default function SpeedScreen({ onBack, onReview }: { onBack: () => void; onReview: (wrong: SessionItem[]) => void }) {
  const c = useC();
  const st = useStyles(make);
  const data = useData();
  const [kind, setKind] = useState(0);
  const [seconds, setSeconds] = useState(180);
  const [items, setItems] = useState<SessionItem[] | null>(null);
  const [result, setResult] = useState<(Done & { best: boolean }) | null>(null);

  const start = () => {
    const flags = new Set(data.flags);
    const keys = new Set(TOPICS[kind].keys);
    // Short questions only: long ones are about reading speed. Easy and medium, so that a round keeps moving
    const pool = ALL_QUESTIONS.filter((q) => keys.has(q.topic) && !flags.has(q.id) && q.q.length < 260 && q.d < 3);
    setResult(null);
    setItems(shuffle(pool).slice(0, seconds / 3).map(prepare));
  };

  const finish = (d: Done) => {
    const score = d.picked.filter((p, i) => p === d.items[i].correct).length;
    setItems(null);
    setResult({ ...d, best: saveSpeed(String(seconds), score) });
  };

  if (items) return <Run items={items} seconds={seconds} onDone={finish} onExit={() => setItems(null)} />;

  const score = result ? result.picked.filter((p, i) => p === result.items[i].correct).length : 0;
  const wrong = result ? result.items.filter((it, i) => i < result.picked.length && result.picked[i] !== it.correct) : [];

  return (
    <View style={{ flex: 1 }}>
      <Header title="Speed round" onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
        {result ? (
          <Card style={{ alignItems: 'center' }}>
            <Text style={st.big}>{score}</Text>
            <Muted>{result.best ? 'correct. New best score!' : 'correct'}</Muted>
            <View style={{ flexDirection: 'row', marginTop: 14, alignSelf: 'stretch' }}>
              <Stat n={result.picked.length} label="Answered" />
              <Stat n={wrong.length} label="Wrong" color={c.bad} />
              <Stat n={result.picked.length ? `${Math.round((score / result.picked.length) * 100)}%` : '–'} label="Accuracy" />
            </View>
            {wrong.length ? <Button label={`Go over the ${wrong.length} wrong`} kind="secondary" onPress={() => onReview(wrong)} style={{ marginTop: 14, alignSelf: 'stretch' }} /> : null}
          </Card>
        ) : (
          <Muted>Answer as many as you can before the time runs out. The next question comes by itself. Wrong answers go to your revision list.</Muted>
        )}
        <Section title="Time" />
        <View style={st.wrap}>
          {TIMES.map((t) => (
            <Chip key={t} label={`${t / 60} min`} on={seconds === t} onPress={() => setSeconds(t)} />
          ))}
        </View>
        <Muted style={{ marginTop: 8 }}>{data.speed[seconds] ? `Your best in ${seconds / 60} min: ${data.speed[seconds]} correct` : 'No score yet for this time.'}</Muted>
        <Section title="Topic" />
        <View style={st.wrap}>
          {TOPICS.map((t, i) => (
            <Chip key={t.name} label={t.name} on={kind === i} onPress={() => setKind(i)} />
          ))}
        </View>
      </ScrollView>
      <View style={st.footer}>
        <Button label={result ? 'Play again' : 'Start'} onPress={start} />
      </View>
    </View>
  );
}

function Run({ items, seconds, onDone, onExit }: { items: SessionItem[]; seconds: number; onDone: (d: Done) => void; onExit: () => void }) {
  const c = useC();
  const st = useStyles(make);
  const end = useRef(Date.now() + seconds * 1000);
  const picked = useRef<number[]>([]);
  const finished = useRef(false);
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [now, setNow] = useState(Date.now());
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const left = Math.max(0, end.current - now);
  const item = items[index];
  const score = useMemo(() => picked.current.filter((p, i) => p === items[i].correct).length, [items, index, choice]);

  const stop = () => {
    if (finished.current) return;
    finished.current = true;
    recordAnswers(picked.current.map((p, i) => ({ id: items[i].question.id, correct: p === items[i].correct })));
    onDone({ items, picked: picked.current });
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
    picked.current.push(i);
    setChoice(i);
    // A wrong answer stays a little longer so the right one can be read
    wait.current = setTimeout(
      () => {
        if (index + 1 >= items.length) stop();
        else {
          setChoice(null);
          setIndex(index + 1);
        }
      },
      i === item.correct ? 350 : 1300,
    );
  };

  const state = (i: number): OptionState => (choice === null ? 'idle' : i === item.correct ? 'correct' : i === choice ? 'wrong' : 'dim');
  const secs = Math.ceil(left / 1000);

  return (
    <View style={{ flex: 1 }}>
      <Header title={`${score} correct`} onBack={onExit} right={<Text style={[st.clock, secs <= 10 && { color: c.bad }]}>{secs}s</Text>} />
      <ProgressBar value={left / (seconds * 1000)} color={secs <= 10 ? c.bad : c.primary} />
      <ScrollView key={index} contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
        <Card>
          <QuestionBlock item={item} showTopic />
        </Card>
        <Options item={item} state={state} onPress={choice === null ? pick : undefined} />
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
    wrap: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
    clock: { fontSize: 20, fontWeight: '800', color: c.primary, fontVariant: ['tabular-nums'] },
    footer: { padding: 12, borderTopWidth: 1, borderTopColor: c.border, backgroundColor: c.card },
  });
