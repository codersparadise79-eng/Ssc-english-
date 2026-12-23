import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Speech from 'expo-speech';
import { useKeepAwake } from 'expo-keep-awake';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors, useC, useStyles } from '../theme';
import { WORD_LISTS, Word, WordList } from '../data/words';
import { saveHeard, useData } from '../lib/store';
import { Button, Chip, Header, Muted, ProgressBar, Section } from '../components/ui';
import { StarButton } from '../components/tools';
import { MY_WORDS, SAVED_WORDS, useList } from './LearnScreen';

type Options = { hindi: boolean; meaning: boolean; example: boolean; rate: number; pause: number };

/** Text without numbering, brackets and line breaks, so that it sounds natural. */
const spoken = (t: string) =>
  t
    .replace(/(^|\n|\s)\d\.\s/g, '$1')
    .replace(/[()]/g, ' ')
    .replace(/\n/g, '. ')
    .replace(/\s*\/\s*/g, ', ')
    .replace(/\.{2,}/g, '.');

/** Reads a word list aloud, one entry after another. The screen stays on while it plays. */
export default function ListenScreen({ list, onBack }: { list?: WordList; onBack: () => void }) {
  const st = useStyles(make);
  const { words, heard } = useData();
  const saved = useList(SAVED_WORDS);
  const mine = useList(MY_WORDS);
  const lists = useMemo(() => [saved, mine, ...WORD_LISTS].filter((l) => l.items.length), [saved, mine]);
  const [key, setKey] = useState(list?.key ?? 'ows');
  const [unknown, setUnknown] = useState(false);
  const [o, setO] = useState<Options>({ hindi: true, meaning: true, example: false, rate: 0.9, pause: 1000 });
  const [playing, setPlaying] = useState<{ title: string; items: Word[]; start: number } | null>(null);
  const [hindiVoice, setHindiVoice] = useState(true);

  useEffect(() => {
    Speech.getAvailableVoicesAsync()
      .then((v) => setHindiVoice(!v.length || v.some((x) => x.language.toLowerCase().startsWith('hi'))))
      .catch(() => {});
  }, []);

  const chosen = lists.find((l) => l.key === key) ?? lists[0];
  const items = unknown ? chosen.items.filter((w) => !(words[w.id]?.b > 0)) : chosen.items;
  const from = !unknown && (heard[chosen.key] ?? 0) < items.length - 1 ? heard[chosen.key] ?? 0 : 0;

  if (playing) {
    return <Player {...playing} options={o} onIndex={(i) => !unknown && saveHeard(chosen.key, i)} onExit={() => setPlaying(null)} />;
  }

  return (
    <View style={{ flex: 1 }}>
      <Header title="Listen" onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
        <Muted>Words are read aloud one after another, so you can revise without touching the phone. Keep the app open; the screen stays on.</Muted>
        <Section title="List" />
        <View style={st.wrap}>
          {lists.map((l) => (
            <Chip key={l.key} label={l.name} on={l.key === chosen.key} onPress={() => setKey(l.key)} />
          ))}
        </View>
        <Section title="Words" />
        <View style={st.wrap}>
          <Chip label="All" on={!unknown} onPress={() => setUnknown(false)} />
          <Chip label="Only those I don't know yet" on={unknown} onPress={() => setUnknown(true)} />
        </View>
        <Section title="Read after each word" />
        <View style={st.wrap}>
          <Chip label="Hindi meaning" on={o.hindi} onPress={() => setO({ ...o, hindi: !o.hindi })} />
          <Chip label="English meaning" on={o.meaning} onPress={() => setO({ ...o, meaning: !o.meaning })} />
          <Chip label="Example" on={o.example} onPress={() => setO({ ...o, example: !o.example })} />
        </View>
        {o.hindi && !hindiVoice ? (
          <Muted style={{ marginTop: 8 }}>This phone has no Hindi voice yet. You can add one in the phone settings under Text-to-speech.</Muted>
        ) : null}
        <Section title="Speed" />
        <View style={st.wrap}>
          {([[0.7, 'Slow'], [0.9, 'Normal'], [1.15, 'Fast']] as [number, string][]).map(([v, l]) => (
            <Chip key={l} label={l} on={o.rate === v} onPress={() => setO({ ...o, rate: v })} />
          ))}
        </View>
        <Section title="Pause between words" />
        <View style={st.wrap}>
          {([[500, 'Short'], [1000, '1 second'], [3000, '3 seconds']] as [number, string][]).map(([v, l]) => (
            <Chip key={l} label={l} on={o.pause === v} onPress={() => setO({ ...o, pause: v })} />
          ))}
        </View>
      </ScrollView>
      <View style={st.footer}>
        {from > 0 ? (
          <Button label="From the start" kind="secondary" onPress={() => setPlaying({ title: chosen.name, items, start: 0 })} style={{ flex: 1 }} />
        ) : null}
        <Button
          label={!items.length ? 'No words here' : from > 0 ? `Continue at ${from + 1}` : `Play ${items.length} words`}
          disabled={!items.length}
          onPress={() => setPlaying({ title: chosen.name, items, start: from })}
          style={{ flex: 1 }}
        />
      </View>
    </View>
  );
}

function Player({
  title,
  items,
  start,
  options,
  onIndex,
  onExit,
}: {
  title: string;
  items: Word[];
  start: number;
  options: Options;
  onIndex: (i: number) => void;
  onExit: () => void;
}) {
  useKeepAwake();
  const c = useC();
  const st = useStyles(make);
  const [index, setIndex] = useState(start);
  const [on, setOn] = useState(true);
  const turn = useRef(0); // changes whenever playback is stopped or moved, so old callbacks are ignored
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const word = items[index];

  const stop = useCallback(() => {
    turn.current++;
    clearTimeout(timer.current);
    Speech.stop();
  }, []);

  useEffect(() => {
    onIndex(index);
    if (!on) return;
    const me = ++turn.current;
    const w = items[index];
    const parts: { text: string; hindi?: boolean }[] = [{ text: w.w }, { text: w.w }];
    if (options.hindi && w.h) parts.push({ text: w.h, hindi: true });
    if (options.meaning) parts.push({ text: w.m });
    if (options.example && w.x) parts.push({ text: w.x });

    const say = (k: number) => {
      if (me !== turn.current) return;
      if (k === parts.length) {
        timer.current = setTimeout(() => {
          if (me !== turn.current) return;
          if (index + 1 < items.length) setIndex(index + 1);
          else setOn(false);
        }, options.pause);
        return;
      }
      const text = spoken(parts[k].text);
      let finished = false;
      const next = () => {
        if (finished || me !== turn.current) return;
        finished = true;
        clearTimeout(timer.current);
        timer.current = setTimeout(() => say(k + 1), 250);
      };
      // Some phones never report the end of a phrase, for example when a voice is missing
      timer.current = setTimeout(next, 4000 + text.length * 130);
      Speech.speak(text, { language: parts[k].hindi ? 'hi-IN' : 'en-IN', rate: options.rate, onDone: next, onError: next });
    };
    say(0);
    return stop;
    // onIndex is a new function on every render of the parent
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, on, items, options, stop]);

  const move = (d: number) => {
    const to = index + d;
    if (to >= 0 && to < items.length) setIndex(to);
  };

  const Control = ({ icon, label, onPress, big, disabled }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; onPress: () => void; big?: boolean; disabled?: boolean }) => (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [st.control, big && st.controlBig, { opacity: disabled ? 0.35 : pressed ? 0.7 : 1 }]}
    >
      <Ionicons name={icon} size={big ? 38 : 28} color={big ? c.onPrimary : c.primary} />
    </Pressable>
  );

  return (
    <View style={{ flex: 1 }}>
      <Header title={title} onBack={onExit} right={<StarButton id={word.id} />} />
      <View style={{ padding: 16, paddingBottom: 0 }}>
        <Muted style={{ marginBottom: 8 }}>
          {index + 1} of {items.length}
        </Muted>
        <ProgressBar value={(index + 1) / items.length} />
      </View>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }}>
        <Text style={st.word}>{word.w}</Text>
        {word.h ? <Text style={st.hindi}>{word.h}</Text> : null}
        <Text style={st.meaning}>{word.m}</Text>
        {word.x ? <Muted style={{ textAlign: 'center', marginTop: 14, fontStyle: 'italic', fontSize: 15 }}>{word.x}</Muted> : null}
      </ScrollView>
      <View style={st.controls}>
        <Control icon="play-skip-back" label="Previous word" onPress={() => move(-1)} disabled={index === 0} />
        <Control icon={on ? 'pause' : 'play'} label={on ? 'Pause' : 'Play'} onPress={() => setOn(!on)} big />
        <Control icon="play-skip-forward" label="Next word" onPress={() => move(1)} disabled={index === items.length - 1} />
      </View>
    </View>
  );
}

const make = (c: Colors) =>
  StyleSheet.create({
    wrap: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
    footer: { flexDirection: 'row', gap: 10, padding: 12, borderTopWidth: 1, borderTopColor: c.border, backgroundColor: c.card },
    word: { fontSize: 34, fontWeight: '800', color: c.text, textAlign: 'center' },
    hindi: { fontSize: 22, lineHeight: 34, color: c.primary, textAlign: 'center', marginTop: 14 },
    meaning: { fontSize: 18, lineHeight: 27, color: c.text, textAlign: 'center', marginTop: 12 },
    controls: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 28, paddingVertical: 18, borderTopWidth: 1, borderTopColor: c.border, backgroundColor: c.card },
    control: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
    controlBig: { width: 72, height: 72, borderRadius: 36, backgroundColor: c.primary },
  });
