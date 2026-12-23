import React, { useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Colors, useC, useStyles } from '../theme';
import { LEVEL_LABEL, Level, QUESTION_BY_ID, Question, TOPICS, TOPIC_BY_KEY, TopicKey, plainText } from '../data/topics';
import { Word, WordList } from '../data/words';
import { Label, useData } from '../lib/store';
import { paceMinutes } from '../lib/session';
import { Button, Card, Chip, Fig, Header, Muted, Tap } from '../components/ui';
import { BookmarkButton, LABELS } from '../components/tools';
import { SAVED_WORDS, WordActions, WordRow, useList } from './LearnScreen';

type Tab = 'questions' | 'words' | 'notes';
type LabelFilter = 'all' | Label | 'none';

export default function SavedScreen({
  onBack,
  onPractise,
  onTest,
  onQuestion,
  onCards,
  onQuiz,
}: {
  onBack: () => void;
  onPractise: (title: string, qs: Question[]) => void;
  onTest: (title: string, qs: Question[], count: number) => void;
  onQuestion: (q: Question) => void;
  onCards: (title: string, deck: Word[]) => void;
  onQuiz: (l: WordList) => void;
}) {
  const c = useC();
  const st = useStyles(make);
  const data = useData();
  const words = useList(SAVED_WORDS);
  const [tab, setTab] = useState<Tab>('questions');
  const [label, setLabel] = useState<LabelFilter>('all');
  const [topic, setTopic] = useState<TopicKey | 'all'>('all');
  const [level, setLevel] = useState<Level>(0);
  const [count, setCount] = useState(25);

  const find = (ids: string[]) => ids.map((id) => QUESTION_BY_ID[id]).filter((q) => q && !data.flags.includes(q.id));
  // Newest first
  const marked = useMemo(() => find(data.bookmarks).reverse(), [data.bookmarks, data.flags]);
  const noted = useMemo(() => find(Object.keys(data.notes)).reverse(), [data.notes, data.flags]);

  const inLabel = (q: Question, l: LabelFilter) => l === 'all' || (l === 'none' ? !data.labels[q.id] : data.labels[q.id] === l);
  const byLabel = marked.filter((q) => inLabel(q, label));
  const topics = TOPICS.map((t) => ({ t, n: byLabel.filter((q) => q.topic === t.key).length })).filter((x) => x.n);
  // A topic with nothing left under the chosen label falls back to all topics
  const activeTopic = topics.some((x) => x.t.key === topic) ? topic : 'all';
  const byTopic = byLabel.filter((q) => activeTopic === 'all' || q.topic === activeTopic);
  const shown = byTopic.filter((q) => level === 0 || q.d === level);
  const n = Math.min(count, shown.length);
  const sizes = [10, 25, 50, 100, 9999].filter((x, i, a) => x < shown.length || (a[i - 1] ?? 0) < shown.length);
  const title = activeTopic === 'all' ? 'Bookmarks' : `Bookmarks: ${TOPIC_BY_KEY[activeTopic].name}`;

  const Tabs = (
    <View style={st.tabs}>
      <Chip label="Questions" count={marked.length} on={tab === 'questions'} onPress={() => setTab('questions')} />
      <Chip label="Cards" count={words.items.length} on={tab === 'words'} onPress={() => setTab('words')} />
      <Chip label="Notes" count={noted.length} on={tab === 'notes'} onPress={() => setTab('notes')} />
    </View>
  );

  const empty = (text: string) => <Muted style={{ textAlign: 'center', marginTop: 32, paddingHorizontal: 16 }}>{text}</Muted>;

  const row = (q: Question, note?: string) => (
    <Tap onPress={() => onQuestion(q)} style={{ marginBottom: 8, paddingRight: 12 }} label={`Open question: ${q.q}`}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Muted style={{ flex: 1, fontSize: 13 }}>
          {TOPIC_BY_KEY[q.topic].name}
          {data.labels[q.id] ? ` · ${LABELS.find((l) => l.key === data.labels[q.id])?.name}` : ''}
        </Muted>
        {note ? null : <BookmarkButton id={q.id} />}
      </View>
      <Text style={st.q} numberOfLines={3}>
        {plainText(q)}
      </Text>
      {q.f ? (
        <View style={st.thumb}>
          <Fig name={q.f} width={240} height={80} />
        </View>
      ) : null}
      {q.of ? null : (
        <Text style={st.opts} numberOfLines={2}>
          {q.o.map((o, i) => `${String.fromCharCode(65 + i)}) ${o}`).join('   ')}
        </Text>
      )}
      {note ? <Text style={st.note}>{note}</Text> : null}
    </Tap>
  );

  return (
    <View style={{ flex: 1 }}>
      <Header title="Bookmarks" onBack={onBack} />
      {tab === 'questions' ? (
        <FlatList
          data={shown}
          keyExtractor={(q) => q.id}
          contentContainerStyle={st.list}
          ListHeaderComponent={
            <View>
              {Tabs}
              {marked.length ? (
                <>
                  {marked.some((q) => data.labels[q.id]) ? (
                    <Row>
                      {(['all', ...LABELS.map((l) => l.key), 'none'] as LabelFilter[])
                        .map((l) => ({ l, k: marked.filter((q) => inLabel(q, l)).length }))
                        .filter((x) => x.l === 'all' || (x.k > 0 && x.k < marked.length) || x.l === label)
                        .map(({ l, k }) => (
                          <Chip key={l} label={l === 'all' ? 'All' : l === 'none' ? 'No label' : LABELS.find((x) => x.key === l)!.name} count={k} on={label === l} onPress={() => setLabel(l)} />
                        ))}
                    </Row>
                  ) : null}
                  {topics.length > 1 ? (
                    <Row>
                      <Chip label="All topics" on={activeTopic === 'all'} onPress={() => setTopic('all')} />
                      {topics.map(({ t, n: k }) => (
                        <Chip key={t.key} label={t.name} count={k} on={activeTopic === t.key} onPress={() => setTopic(t.key)} />
                      ))}
                    </Row>
                  ) : null}
                  <Row>
                    {([0, 1, 2, 3] as Level[]).map((l) => (
                      <Chip key={l} label={l === 0 ? 'Any level' : LEVEL_LABEL[l]} on={level === l} onPress={() => setLevel(l)} />
                    ))}
                  </Row>
                  <Card style={{ marginTop: 4, marginBottom: 16 }}>
                    <Text style={st.cardTitle}>Test on these questions</Text>
                    <Muted style={{ marginTop: 2 }}>{n ? `${n} questions in ${paceMinutes(n)} minutes, +2 / −0.5. Answers are shown at the end.` : 'No bookmarks match these filters.'}</Muted>
                    {sizes.length > 1 ? (
                      <View style={[st.filters, { marginTop: 12, marginBottom: 0 }]}>
                        {sizes.map((x) => (
                          <Chip key={x} label={x >= shown.length ? `All ${shown.length}` : String(x)} on={count === x || (x >= shown.length && count > x)} onPress={() => setCount(x)} />
                        ))}
                      </View>
                    ) : null}
                    <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
                      <Button label="Start test" disabled={!n} onPress={() => onTest(`${title} test`, shown, n)} style={{ flex: 1 }} />
                      <Button label="Practise" kind="secondary" disabled={!n} onPress={() => onPractise(title, shown)} style={{ flex: 1 }} />
                    </View>
                  </Card>
                </>
              ) : null}
            </View>
          }
          ListEmptyComponent={marked.length ? undefined : empty('Tap the bookmark at the top of any question to save it. You can bookmark in practice, in tests and in test results, then take a test on your saved questions here.')}
          renderItem={({ item }) => row(item)}
        />
      ) : tab === 'words' ? (
        <FlatList
          data={words.items}
          keyExtractor={(w) => w.id}
          contentContainerStyle={st.list}
          ListHeaderComponent={
            <View>
              {Tabs}
              <WordActions list={words} onCards={onCards} onQuiz={onQuiz} />
            </View>
          }
          ListEmptyComponent={empty('Tap the star next to a card in the fact lists, flashcards or search to save it here.')}
          renderItem={({ item }) => <WordRow word={item} known={(data.words[item.id]?.b ?? 0) > 0} />}
        />
      ) : (
        <FlatList
          data={noted}
          keyExtractor={(q) => q.id}
          contentContainerStyle={st.list}
          ListHeaderComponent={
            <View>
              {Tabs}
              {noted.length ? <Button label={`Practise these ${noted.length}`} onPress={() => onPractise('Questions with notes', noted)} style={{ marginBottom: 14 }} /> : null}
            </View>
          }
          ListEmptyComponent={empty('After you answer a question, tap Add note to write down a trick or a rule. All your notes are listed here.')}
          renderItem={({ item }) => row(item, data.notes[item.id])}
        />
      )}
    </View>
  );
}

/** One line of chips that scrolls sideways. */
function Row({ children }: { children: React.ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ marginHorizontal: -16, marginBottom: 10 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
      {children}
    </ScrollView>
  );
}

const make = (c: Colors) =>
  StyleSheet.create({
    tabs: { flexDirection: 'row', gap: 8, marginBottom: 14 },
    filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
    list: { padding: 16, paddingBottom: 32 },
    cardTitle: { fontSize: 16, fontWeight: '700', color: c.text },
    q: { fontSize: 15, color: c.text, lineHeight: 22, marginTop: 4 },
    thumb: { alignSelf: 'flex-start', backgroundColor: '#FFFFFF', borderRadius: 8, padding: 6, marginTop: 8 },
    opts: { fontSize: 13.5, color: c.muted, lineHeight: 19, marginTop: 5 },
    note: { fontSize: 14.5, color: c.text, lineHeight: 21, marginTop: 8, backgroundColor: c.warnSoft, borderRadius: 8, padding: 10, overflow: 'hidden' },
  });
