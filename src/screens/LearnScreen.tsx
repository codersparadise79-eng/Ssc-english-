import React, { useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Colors, useC, useStyles } from '../theme';
import { WORD_LISTS, Word, WordList } from '../data/words';
import { NOTES, Note } from '../data/notes';
import { STEPS, dayNumber, markWord, useData } from '../lib/store';
import { shuffle } from '../lib/session';
import { Button, Card, Header, Muted, ProgressBar, Section, SpeakButton, Stat, Tap } from '../components/ui';

export default function LearnScreen({ onList, onNote }: { onList: (l: WordList) => void; onNote: (n: Note) => void }) {
  const st = useStyles(make);
  const c = useC();
  const { words } = useData();
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
      <Text style={st.title}>Learn</Text>
      <Section title="Word lists and flashcards" />
      {WORD_LISTS.map((l) => {
        const known = l.items.filter((w) => (words[w.id]?.b ?? 0) > 0).length;
        return (
          <Tap key={l.key} onPress={() => onList(l)} style={{ marginBottom: 10 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={[st.name, { flex: 1 }]}>{l.name}</Text>
              <Muted>
                {known}/{l.items.length}
              </Muted>
            </View>
            <Muted style={{ marginTop: 2, marginBottom: 10 }}>{l.desc}</Muted>
            <ProgressBar value={known / l.items.length} color={c.good} />
          </Tap>
        );
      })}
      <Section title="Grammar rules" />
      {NOTES.map((n) => (
        <Tap key={n.key} onPress={() => onNote(n)} style={{ marginBottom: 8, paddingVertical: 13 }}>
          <Text style={st.name}>{n.title}</Text>
          <Muted style={{ fontSize: 13 }}>{n.rules.length} rules</Muted>
        </Tap>
      ))}
    </ScrollView>
  );
}

const DECK = 20;

export function WordListScreen({ list, onBack }: { list: WordList; onBack: () => void }) {
  const st = useStyles(make);
  const c = useC();
  const { words } = useData();
  const [q, setQ] = useState('');
  const [deck, setDeck] = useState<Word[] | null>(null);
  const today = dayNumber();
  const due = list.items.filter((w) => words[w.id] && words[w.id].n <= today && words[w.id].b < STEPS.length);
  const fresh = list.items.filter((w) => !words[w.id]);
  const known = list.items.filter((w) => (words[w.id]?.b ?? 0) > 0).length;
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? list.items.filter((w) => w.w.toLowerCase().includes(t) || w.m.toLowerCase().includes(t)) : list.items;
  }, [q, list]);

  if (deck) return <Cards title={list.name} deck={deck} onExit={() => setDeck(null)} />;

  const start = () => {
    const d = shuffle(due).slice(0, DECK);
    // New words come in list order; when everything has been seen, repeat at random
    d.push(...fresh.slice(0, DECK - d.length));
    setDeck(d.length ? shuffle(d) : shuffle(list.items).slice(0, DECK));
  };

  return (
    <View style={{ flex: 1 }}>
      <Header title={list.name} onBack={onBack} />
      <FlatList
        data={shown}
        keyExtractor={(w) => w.id}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={15}
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        ListHeaderComponent={
          <View>
            <Card>
              <View style={{ flexDirection: 'row' }}>
                <Stat n={list.items.length} label="Words" />
                <Stat n={known} label="Known" color={c.good} />
                <Stat n={due.length} label="Due today" color={c.primary} />
              </View>
              <Button label={`Start flashcards (${DECK})`} onPress={start} style={{ marginTop: 14 }} />
            </Card>
            <TextInput
              value={q}
              onChangeText={setQ}
              placeholder="Search this list"
              placeholderTextColor={c.muted}
              style={st.input}
              autoCorrect={false}
            />
          </View>
        }
        ListEmptyComponent={<Muted style={{ textAlign: 'center', marginTop: 16 }}>No match.</Muted>}
        renderItem={({ item }) => <WordRow word={item} known={(words[item.id]?.b ?? 0) > 0} />}
      />
    </View>
  );
}

export function WordRow({ word, known }: { word: Word; known?: boolean }) {
  const st = useStyles(make);
  const c = useC();
  return (
    <View style={st.row}>
      <View style={{ flex: 1 }}>
        <Text style={st.word} selectable>
          {word.w}
          {known ? <Text style={{ color: c.good }}> ✓</Text> : null}
        </Text>
        <Text style={st.meaning} selectable>
          {word.h ? `${word.h}: ` : ''}
          {word.m}
        </Text>
        {word.x ? <Muted style={{ marginTop: 2, fontStyle: 'italic' }}>{word.x}</Muted> : null}
      </View>
      <SpeakButton text={word.w} />
    </View>
  );
}

function Cards({ title, deck, onExit }: { title: string; deck: Word[]; onExit: () => void }) {
  const st = useStyles(make);
  const c = useC();
  const [i, setI] = useState(0);
  const [open, setOpen] = useState(false);
  const known = useRef(0);
  const w = deck[i];

  const next = (ok: boolean) => {
    markWord(w.id, ok);
    if (ok) known.current++;
    setOpen(false);
    setI(i + 1);
  };

  if (!w) {
    return (
      <View style={{ flex: 1 }}>
        <Header title={title} onBack={onExit} />
        <View style={{ padding: 16 }}>
          <Card style={{ alignItems: 'center' }}>
            <Text style={st.big}>
              {known.current}/{deck.length}
            </Text>
            <Muted style={{ textAlign: 'center' }}>known. The others will come back in your next deck.</Muted>
          </Card>
          <Button label="Done" onPress={onExit} style={{ marginTop: 16 }} />
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <Header title={title} onBack={onExit} right={<SpeakButton text={w.w} />} />
      <View style={{ padding: 16, paddingBottom: 0 }}>
        <Muted style={{ marginBottom: 8 }}>
          Card {i + 1} of {deck.length}
        </Muted>
        <ProgressBar value={(i + 1) / deck.length} />
      </View>
      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 16 }}>
        <Pressable onPress={() => setOpen(true)} disabled={open} style={st.flash} accessibilityRole="button" accessibilityLabel={open ? undefined : `${w.w}. Tap to see the meaning`}>
          <Text style={st.big}>{w.w}</Text>
          {open ? (
            <View style={{ marginTop: 18, alignItems: 'center' }}>
              {w.h ? <Text style={[st.flashMeaning, { color: c.primary, marginBottom: 6 }]}>{w.h}</Text> : null}
              <Text style={st.flashMeaning}>{w.m}</Text>
              {w.x ? <Muted style={{ marginTop: 14, textAlign: 'center', fontStyle: 'italic', fontSize: 15 }}>{w.x}</Muted> : null}
            </View>
          ) : (
            <Muted style={{ marginTop: 18 }}>Tap to see the meaning</Muted>
          )}
        </Pressable>
      </ScrollView>
      <View style={st.footer}>
        {open ? (
          <>
            <Button label="Still learning" kind="secondary" onPress={() => next(false)} style={{ flex: 1 }} />
            <Button label="I know it" onPress={() => next(true)} style={{ flex: 1 }} />
          </>
        ) : (
          <Button label="Show meaning" onPress={() => setOpen(true)} style={{ flex: 1 }} />
        )}
      </View>
    </View>
  );
}

export function NoteScreen({ note, onBack, onPractice }: { note: Note; onBack: () => void; onPractice?: () => void }) {
  const st = useStyles(make);
  return (
    <View style={{ flex: 1 }}>
      <Header title={note.title} onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        {note.rules.map((r, i) => (
          <Card key={i} style={{ marginBottom: 10 }}>
            <Text style={st.rule}>
              {i + 1}. {r.r}
            </Text>
            {r.x.map((x, k) => (
              <Text key={k} style={st.example} selectable>
                {x}
              </Text>
            ))}
          </Card>
        ))}
        {onPractice ? <Button label="Practise this topic" onPress={onPractice} style={{ marginTop: 8 }} /> : null}
      </ScrollView>
    </View>
  );
}

const make = (c: Colors) =>
  StyleSheet.create({
    title: { fontSize: 26, fontWeight: '800', color: c.text, marginTop: 8 },
    name: { fontSize: 16, fontWeight: '700', color: c.text },
    input: {
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
      color: c.text,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 11,
      fontSize: 16,
      marginTop: 14,
      marginBottom: 6,
    },
    row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: c.border },
    word: { fontSize: 16.5, fontWeight: '700', color: c.text },
    meaning: { fontSize: 15, color: c.text, lineHeight: 22, marginTop: 2 },
    big: { fontSize: 28, fontWeight: '800', color: c.text, textAlign: 'center' },
    flash: {
      flexGrow: 1,
      minHeight: 260,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
    },
    flashMeaning: { fontSize: 19, lineHeight: 27, color: c.text, textAlign: 'center' },
    footer: { flexDirection: 'row', gap: 10, padding: 12, borderTopWidth: 1, borderTopColor: c.border, backgroundColor: c.card },
    rule: { fontSize: 16, fontWeight: '700', color: c.text, lineHeight: 23 },
    example: { fontSize: 15, color: c.text, lineHeight: 22, marginTop: 7 },
  });
