import React, { useDeferredValue, useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, TextInput, View } from 'react-native';
import { Colors, useC, useStyles } from '../theme';
import { ALL_QUESTIONS, Question, TOPIC_BY_KEY, plainText } from '../data/topics';
import { ALL_WORDS, Word } from '../data/words';
import { Chip, Header, Muted, Tap } from '../components/ui';
import { BookmarkButton } from '../components/tools';
import { WordRow } from './LearnScreen';

const LIMIT = 100;
type Row = { kind: 'q'; q: Question } | { kind: 'w'; w: Word; list: string };

export default function SearchScreen({ onBack, onQuestion }: { onBack: () => void; onQuestion: (q: Question) => void }) {
  const c = useC();
  const st = useStyles(make);
  const [text, setText] = useState('');
  const [tab, setTab] = useState<'w' | 'q'>('q');
  const term = useDeferredValue(text.trim().toLowerCase());

  const found = useMemo(() => {
    if (term.length < 2) return { w: [] as Row[], q: [] as Row[] };
    // Matches at the start of the word come first
    const w = ALL_WORDS.filter(({ word }) => word.w.toLowerCase().includes(term) || word.m.toLowerCase().includes(term))
      .sort((a, b) => Number(b.word.w.toLowerCase().startsWith(term)) - Number(a.word.w.toLowerCase().startsWith(term)))
      .map(({ word, list }): Row => ({ kind: 'w', w: word, list: list.name }));
    const q = ALL_QUESTIONS.filter((x) => x.q.toLowerCase().includes(term) || x.src?.toLowerCase().includes(term) || x.o.some((o) => o.toLowerCase().includes(term))).map(
      (x): Row => ({ kind: 'q', q: x }),
    );
    return { w, q };
  }, [term]);

  const rows = (tab === 'w' ? found.w : found.q).slice(0, LIMIT);

  return (
    <View style={{ flex: 1 }}>
      <Header title="Search" onBack={onBack} />
      <View style={{ padding: 16, paddingBottom: 8 }}>
        <TextInput
          value={text}
          onChangeText={setText}
          autoFocus
          autoCorrect={false}
          placeholder="Part of a question, an exam date or a fact"
          placeholderTextColor={c.muted}
          style={st.input}
        />
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
          <Chip label="Questions" count={found.q.length} on={tab === 'q'} onPress={() => setTab('q')} />
          <Chip label="Facts" count={found.w.length} on={tab === 'w'} onPress={() => setTab('w')} />
        </View>
      </View>
      <FlatList
        data={rows}
        keyboardShouldPersistTaps="handled"
        keyExtractor={(r) => (r.kind === 'q' ? r.q.id : r.w.id)}
        contentContainerStyle={{ padding: 16, paddingTop: 4 }}
        ListEmptyComponent={
          <Muted style={{ textAlign: 'center', marginTop: 24 }}>
            {term.length < 2 ? 'Type at least two letters or digits.' : `No ${tab === 'w' ? 'facts' : 'questions'} found.`}
          </Muted>
        }
        renderItem={({ item }) =>
          item.kind === 'w' ? (
            <WordRow word={item.w} />
          ) : (
            <Tap onPress={() => onQuestion(item.q)} style={{ marginBottom: 8 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Muted style={{ fontSize: 13 }}>{TOPIC_BY_KEY[item.q.topic].name}</Muted>
                <BookmarkButton id={item.q.id} />
              </View>
              <Text style={st.q} numberOfLines={3}>
                {plainText(item.q)}
              </Text>
            </Tap>
          )
        }
      />
    </View>
  );
}

const make = (c: Colors) =>
  StyleSheet.create({
    input: {
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
      color: c.text,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 11,
      fontSize: 16,
    },
    q: { fontSize: 15, color: c.text, lineHeight: 22, marginTop: 4 },
  });
