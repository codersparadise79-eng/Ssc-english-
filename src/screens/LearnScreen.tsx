import React, { useMemo, useRef, useState } from 'react';
import { Alert, FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors, useC, useStyles } from '../theme';
import { ALL_WORDS, WORD_LISTS, Word, WordList, findWord } from '../data/words';
import { NOTES, Note } from '../data/notes';
import { STEPS, dayNumber, deleteWord, markWord, saveWord, useData } from '../lib/store';
import { shuffle } from '../lib/session';
import { canQuiz, quizSize } from '../lib/quiz';
import { StarButton } from '../components/tools';
import { Button, Card, Header, Muted, ProgressBar, Section, SpeakButton, Stat, Tap } from '../components/ui';

/** Lists made from the user's own data. */
export const MY_WORDS: WordList = { key: 'mine', name: 'My words', desc: 'Words you add yourself, for example from a newspaper', items: [] };
export const SAVED_WORDS: WordList = { key: 'stars', name: 'Saved words', desc: 'Words you marked with a star', items: [] };

/** Fills in the two lists above from the saved data; other lists are returned unchanged. */
export function useList(list: WordList): WordList {
  const { stars, mine } = useData();
  return useMemo(() => {
    if (list.key === 'mine') return { ...list, items: mine };
    if (list.key === 'stars') return { ...list, items: stars.map((id) => findWord(id, mine)).filter((w): w is Word => !!w).reverse() };
    return list;
  }, [list, stars, mine]);
}

export default function LearnScreen({
  onList,
  onNote,
  onQuiz,
  onListen,
}: {
  onList: (l: WordList) => void;
  onNote: (n: Note) => void;
  onQuiz: () => void;
  onListen: () => void;
}) {
  const st = useStyles(make);
  const c = useC();
  const { words } = useData();
  const saved = useList(SAVED_WORDS);
  const mine = useList(MY_WORDS);
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
      <Text style={st.title}>Learn</Text>
      <Tap onPress={onQuiz} style={{ marginTop: 14 }}>
        <Text style={st.name}>Word quiz</Text>
        <Muted style={{ marginTop: 2 }}>Test yourself on meanings, idioms, prepositions, or from Hindi to English.</Muted>
      </Tap>
      <Tap onPress={onListen} style={{ marginTop: 10 }}>
        <Text style={st.name}>Listen</Text>
        <Muted style={{ marginTop: 2 }}>Hear words with their Hindi and English meanings, one after another.</Muted>
      </Tap>

      <Section title="Your words" />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {[saved, mine].map((l) => (
          <Tap key={l.key} onPress={() => onList(l)} style={{ flex: 1 }}>
            <Text style={st.name}>{l.name}</Text>
            <Muted style={{ marginTop: 2 }}>{l.items.length === 1 ? '1 word' : `${l.items.length} words`}</Muted>
          </Tap>
        ))}
      </View>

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

/** Cards due today first, then new words in list order; when everything has been seen, repeats at random. */
export function buildDeck(items: Word[], words: Record<string, { b: number; n: number }>, size = DECK): Word[] {
  const today = dayNumber();
  const due = items.filter((w) => words[w.id] && words[w.id].n <= today && words[w.id].b < STEPS.length);
  const d = shuffle(due).slice(0, size);
  d.push(...items.filter((w) => !words[w.id]).slice(0, size - d.length));
  return d.length ? shuffle(d) : shuffle(items).slice(0, size);
}

/** Cards and quiz buttons above a list of words. */
export function WordActions({
  list,
  onCards,
  onQuiz,
  onListen,
}: {
  list: WordList;
  onCards: (title: string, deck: Word[]) => void;
  onQuiz: (l: WordList) => void;
  onListen: (l: WordList) => void;
}) {
  const { words } = useData();
  const quiz = useMemo(() => canQuiz(list.key) && quizSize(list.items) >= 4, [list]);
  const deck = Math.min(DECK, list.items.length);
  if (!deck) return null;
  return (
    <View style={{ marginTop: 14, gap: 10 }}>
      <Button label={`Flashcards (${deck})`} onPress={() => onCards(list.name, buildDeck(list.items, words))} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {quiz ? <Button label="Quiz" kind="secondary" onPress={() => onQuiz(list)} style={{ flex: 1 }} /> : null}
        <Button label="Listen" kind="secondary" onPress={() => onListen(list)} style={{ flex: 1 }} />
      </View>
    </View>
  );
}

export function WordListScreen({
  list: given,
  onBack,
  onCards,
  onQuiz,
  onListen,
  onEdit,
}: {
  list: WordList;
  onBack: () => void;
  onCards: (title: string, deck: Word[]) => void;
  onQuiz: (l: WordList) => void;
  onListen: (l: WordList) => void;
  /** Opens the form to add a word, or to change one of the user's own words. */
  onEdit: (w?: Word) => void;
}) {
  const st = useStyles(make);
  const c = useC();
  const list = useList(given);
  const { words } = useData();
  const [q, setQ] = useState('');
  const today = dayNumber();
  const due = list.items.filter((w) => words[w.id] && words[w.id].n <= today && words[w.id].b < STEPS.length).length;
  const known = list.items.filter((w) => (words[w.id]?.b ?? 0) > 0).length;
  const own = list.key === 'mine';
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? list.items.filter((w) => w.w.toLowerCase().includes(t) || w.m.toLowerCase().includes(t) || w.h?.includes(t)) : list.items;
  }, [q, list]);

  return (
    <View style={{ flex: 1 }}>
      <Header
        title={list.name}
        onBack={onBack}
        right={
          own ? (
            <Pressable onPress={() => onEdit()} hitSlop={12} accessibilityRole="button" accessibilityLabel="Add a word">
              <Ionicons name="add" size={28} color={c.primary} />
            </Pressable>
          ) : null
        }
      />
      <FlatList
        data={shown}
        keyExtractor={(w) => w.id}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={15}
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        ListHeaderComponent={
          list.items.length ? (
            <View>
              <Card>
                <View style={{ flexDirection: 'row' }}>
                  <Stat n={list.items.length} label="Words" />
                  <Stat n={known} label="Known" color={c.good} />
                  <Stat n={due} label="Due today" color={c.primary} />
                </View>
                <WordActions list={list} onCards={onCards} onQuiz={onQuiz} onListen={onListen} />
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
          ) : undefined
        }
        ListEmptyComponent={
          list.items.length ? (
            <Muted style={{ textAlign: 'center', marginTop: 16 }}>No match.</Muted>
          ) : (
            <View style={{ marginTop: 40, alignItems: 'center' }}>
              <Muted style={{ textAlign: 'center' }}>
                {own ? 'Add words you meet while reading. They get flashcards like the other lists.' : 'Tap the star next to any word to save it here.'}
              </Muted>
              {own ? <Button label="Add a word" onPress={() => onEdit()} style={{ marginTop: 16, alignSelf: 'stretch' }} /> : null}
            </View>
          )
        }
        renderItem={({ item }) => <WordRow word={item} known={(words[item.id]?.b ?? 0) > 0} onPress={own ? () => onEdit(item) : undefined} />}
      />
    </View>
  );
}

export function WordRow({ word, known, onPress }: { word: Word; known?: boolean; onPress?: () => void }) {
  const st = useStyles(make);
  const c = useC();
  return (
    <View style={st.row}>
      <Pressable style={{ flex: 1 }} onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined} accessibilityHint={onPress ? 'Change this word' : undefined}>
        <Text style={st.word} selectable={!onPress}>
          {word.w}
          {word.l ? <Text style={{ fontSize: 13, fontWeight: '500', color: c.muted }}> {word.l}</Text> : null}
          {known ? <Text style={{ color: c.good }}> ✓</Text> : null}
        </Text>
        {word.h ? (
          <Text style={[st.meaning, { color: c.primary }]} selectable={!onPress}>
            {word.h}
          </Text>
        ) : null}
        <Text style={st.meaning} selectable={!onPress}>
          {word.m}
        </Text>
        {word.x ? <Muted style={{ marginTop: 2, fontStyle: 'italic' }}>{word.x}</Muted> : null}
      </Pressable>
      <SpeakButton text={word.w} />
      <StarButton id={word.id} />
    </View>
  );
}

/** Add or change one of the user's own words. */
export function WordFormScreen({ word, onBack }: { word?: Word; onBack: () => void }) {
  const st = useStyles(make);
  const c = useC();
  const [w, setW] = useState(word?.w ?? '');
  const [m, setM] = useState(word?.m ?? '');
  const [x, setX] = useState(word?.x ?? '');
  const ready = w.trim() && m.trim();
  const known = useMemo(() => {
    const t = w.trim().toLowerCase();
    return !word && t.length > 2 ? ALL_WORDS.find((a) => a.word.w.toLowerCase() === t) : undefined;
  }, [w, word]);

  const save = () => {
    saveWord({ id: word?.id, w, m, x });
    onBack();
  };
  const remove = () =>
    Alert.alert('Delete this word?', word?.w, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteWord(word!.id);
          onBack();
        },
      },
    ]);

  return (
    <View style={{ flex: 1 }}>
      <Header title={word ? 'Change word' : 'Add a word'} onBack={onBack} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingTop: 2, paddingBottom: 32 }}>
        <TextInput value={w} onChangeText={setW} autoFocus={!word} autoCapitalize="none" placeholder="Word or phrase" placeholderTextColor={c.muted} style={st.input} />
        {known ? (
          <Card style={{ marginTop: 8 }}>
            <Muted>Already in {known.list.name}:</Muted>
            <Text style={st.meaning}>{known.word.m}</Text>
            <Button label="Use this meaning" kind="secondary" onPress={() => setM(known.word.m)} style={{ marginTop: 10 }} />
          </Card>
        ) : null}
        <TextInput value={m} onChangeText={setM} multiline placeholder="Meaning, in English or Hindi" placeholderTextColor={c.muted} style={[st.input, { minHeight: 74 }]} textAlignVertical="top" />
        <TextInput value={x} onChangeText={setX} multiline placeholder="Example sentence (optional)" placeholderTextColor={c.muted} style={[st.input, { minHeight: 74 }]} textAlignVertical="top" />
        <Button label="Save word" onPress={save} disabled={!ready} style={{ marginTop: 14 }} />
        {word ? <Button label="Delete word" kind="secondary" onPress={remove} style={{ marginTop: 12 }} /> : null}
      </ScrollView>
    </View>
  );
}

export function CardsScreen({ title, deck, onExit }: { title: string; deck: Word[]; onExit: () => void }) {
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
      <Header title={title} onBack={onExit} right={
          <>
            <SpeakButton text={w.w} />
            <StarButton id={w.id} />
          </>
        } />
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
