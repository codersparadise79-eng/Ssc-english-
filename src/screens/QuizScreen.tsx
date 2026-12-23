import React, { useMemo, useRef, useState } from 'react';
import { ScrollView, ScrollViewInstance, StyleSheet, Text, View } from 'react-native';
import { Colors, useStyles } from '../theme';
import { WORD_LISTS, WordList } from '../data/words';
import { QuizItem, QuizMode, buildQuiz, canQuiz, quizSize } from '../lib/quiz';
import { markWord, toggleStar, useData } from '../lib/store';
import { Button, Card, Chip, Header, Muted, OptionButton, OptionState, ProgressBar, Section, SpeakButton } from '../components/ui';
import { StarButton } from '../components/tools';
import { MY_WORDS, SAVED_WORDS, WordRow, useList } from './LearnScreen';

const MODES: { key: QuizMode; name: string }[] = [
  { key: 'mixed', name: 'Mixed' },
  { key: 'meaning', name: 'Find the meaning' },
  { key: 'word', name: 'Find the word' },
  { key: 'hindi', name: 'Hindi to English' },
];

/** Choose the lists, then answer. Answers count towards the flashcard steps of each word. */
export default function QuizScreen({ list, onBack }: { list?: WordList; onBack: () => void }) {
  const saved = useList(SAVED_WORDS);
  const mine = useList(MY_WORDS);
  const lists = useMemo(
    () => [saved, mine, ...WORD_LISTS.filter((l) => canQuiz(l.key))].map((l) => ({ l, n: quizSize(l.items) })).filter((x) => x.n >= 4),
    [saved, mine],
  );
  const [on, setOn] = useState<string[]>(list ? [list.key] : ['idioms', 'ows', 'phrasal']);
  const [mode, setMode] = useState<QuizMode>('mixed');
  const [count, setCount] = useState(20);
  const [items, setItems] = useState<QuizItem[] | null>(null);
  const [run, setRun] = useState(0);

  const chosen = lists.filter((x) => on.includes(x.l.key));
  const total = chosen.reduce((n, x) => n + x.n, 0);

  const start = () => {
    // The same number of words from each list, so a long list does not crowd out a short one
    const seen = new Set<string>();
    const each = Math.ceil(count / chosen.length);
    const parts = chosen.map((x) => buildQuiz(x.l.items, Math.max(each, count), mode));
    const out: QuizItem[] = [];
    for (let i = 0; out.length < count && parts.some((p) => p.length > i); i++) {
      for (const p of parts) {
        if (p[i] && out.length < count && !seen.has(p[i].word.id)) {
          seen.add(p[i].word.id);
          out.push(p[i]);
        }
      }
    }
    setItems(out);
    setRun((r) => r + 1);
  };

  if (items) return <Run key={run} items={items} onExit={list ? onBack : () => setItems(null)} onAgain={start} />;

  return (
    <View style={{ flex: 1 }}>
      <Header title="Word quiz" onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 0, paddingBottom: 24 }}>
        <Section title="Words from" />
        <View style={wrap}>
          {lists.map(({ l, n }) => (
            <Chip key={l.key} label={l.name} count={n} on={on.includes(l.key)} onPress={() => setOn((v) => (v.includes(l.key) ? v.filter((k) => k !== l.key) : [...v, l.key]))} />
          ))}
        </View>
        <Section title="Type of question" />
        <View style={wrap}>
          {MODES.map((m) => (
            <Chip key={m.key} label={m.name} on={mode === m.key} onPress={() => setMode(m.key)} />
          ))}
        </View>
        <Section title="Questions" />
        <View style={wrap}>
          {[10, 20, 30, 50].map((n) => (
            <Chip key={n} label={String(n)} on={count === n} onPress={() => setCount(n)} />
          ))}
        </View>
      </ScrollView>
      <View style={{ padding: 12 }}>
        <Button label={total ? `Start: ${Math.min(count, total)} questions` : 'Choose at least one list'} disabled={!total} onPress={start} />
      </View>
    </View>
  );
}

const wrap = { flexDirection: 'row', gap: 8, flexWrap: 'wrap' } as const;

function Run({ items, onExit, onAgain }: { items: QuizItem[]; onExit: () => void; onAgain: () => void }) {
  const st = useStyles(make);
  const { stars } = useData();
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<(number | null)[]>(() => items.map(() => null));
  const scroll = useRef<ScrollViewInstance>(null);
  const item = items[index] as QuizItem | undefined;
  const right = picked.filter((p, i) => p === items[i].correct).length;

  if (!item) {
    const wrong = items.filter((it, i) => picked[i] !== it.correct).map((it) => it.word);
    const unsaved = wrong.filter((w) => !stars.includes(w.id));
    return (
      <View style={{ flex: 1 }}>
        <Header title="Word quiz" onBack={onExit} />
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
          <Card style={{ alignItems: 'center' }}>
            <Text style={st.big}>
              {right}/{items.length}
            </Text>
            <Muted>{items.length ? Math.round((right / items.length) * 100) : 0}% correct</Muted>
          </Card>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
            <Button label="New quiz" onPress={onAgain} style={{ flex: 1 }} />
            <Button label="Done" kind="secondary" onPress={onExit} style={{ flex: 1 }} />
          </View>
          {wrong.length ? (
            <>
              <Section title="Words to learn" />
              {unsaved.length ? <Button label={unsaved.length === 1 ? 'Save this word' : `Save all ${unsaved.length} words`} kind="secondary" onPress={() => unsaved.forEach((w) => toggleStar(w.id))} /> : null}
              {wrong.map((w) => (
                <WordRow key={w.id} word={w} />
              ))}
            </>
          ) : null}
        </ScrollView>
      </View>
    );
  }

  const choice = picked[index];
  const answered = choice !== null;
  const pick = (i: number) => {
    if (answered) return;
    setPicked((p) => p.map((v, k) => (k === index ? i : v)));
    markWord(item.word.id, i === item.correct);
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 60);
  };
  const state = (i: number): OptionState => (!answered ? 'idle' : i === item.correct ? 'correct' : i === choice ? 'wrong' : 'dim');

  return (
    <View style={{ flex: 1 }}>
      <Header title="Word quiz" onBack={onExit} right={<StarButton id={item.word.id} />} />
      <View style={{ padding: 16, paddingBottom: 0 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
          <Muted>
            Question {index + 1} of {items.length}
          </Muted>
          <Muted>✓ {right}</Muted>
        </View>
        <ProgressBar value={(index + 1) / items.length} />
      </View>
      <ScrollView ref={scroll} contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
        <Card>
          <Muted style={{ marginBottom: 8 }}>{item.ask}</Muted>
          <Text style={[st.prompt, item.prompt.length > 40 && { fontSize: 18, lineHeight: 27, fontWeight: '600' }]}>{item.prompt}</Text>
          {item.hint ? <Muted style={{ marginTop: 6 }}>{item.hint}</Muted> : null}
        </Card>
        {item.options.map((o, i) => (
          <OptionButton key={`${index}-${i}`} label={o} index={i} state={state(i)} onPress={answered ? undefined : () => pick(i)} />
        ))}
        {answered ? (
          <Card style={{ marginTop: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={[st.word, { flexShrink: 1 }]}>{item.word.w}</Text>
              <SpeakButton text={item.word.w} />
            </View>
            {item.word.h ? <Text style={st.meaning}>{item.word.h}</Text> : null}
            <Text style={st.meaning}>{item.word.m}</Text>
            {item.word.x ? <Muted style={{ marginTop: 6, fontStyle: 'italic' }}>{item.word.x}</Muted> : null}
          </Card>
        ) : null}
      </ScrollView>
      <View style={st.footer}>
        <Button
          label={index === items.length - 1 ? 'Finish' : answered ? 'Next' : 'Skip'}
          onPress={() => {
            setIndex(index + 1);
            scroll.current?.scrollTo({ y: 0, animated: false });
          }}
        />
      </View>
    </View>
  );
}

const make = (c: Colors) =>
  StyleSheet.create({
    big: { fontSize: 40, fontWeight: '800', color: c.text },
    prompt: { fontSize: 24, fontWeight: '800', color: c.text },
    word: { fontSize: 18, fontWeight: '800', color: c.text },
    meaning: { fontSize: 15.5, color: c.text, lineHeight: 23, marginTop: 4 },
    footer: { padding: 12, borderTopWidth: 1, borderTopColor: c.border, backgroundColor: c.card },
  });
