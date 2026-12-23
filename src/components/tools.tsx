import React, { useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors, useC, useStyles } from '../theme';
import { Label, setLabel, setNote, toggleBookmark, toggleFlag, toggleStar, useData } from '../lib/store';
import { SessionItem } from '../lib/session';
import { Chip, Header, Muted } from './ui';

export const LABELS: { key: Label; name: string }[] = [
  { key: 'imp', name: 'Important' },
  { key: 'doubt', name: 'Doubt' },
  { key: 'learn', name: 'Learn' },
];

/** Bookmark icon for a page header. */
export function BookmarkButton({ id }: { id: string }) {
  const c = useC();
  const on = useData().bookmarks.includes(id);
  return (
    <Pressable onPress={() => toggleBookmark(id)} hitSlop={10} accessibilityRole="button" accessibilityLabel={on ? 'Remove bookmark' : 'Bookmark'}>
      <Ionicons name={on ? 'bookmark' : 'bookmark-outline'} size={23} color={on ? c.warn : c.muted} />
    </Pressable>
  );
}

/** Star icon that saves a card. */
export function StarButton({ id }: { id: string }) {
  const c = useC();
  const on = useData().stars.includes(id);
  return (
    <Pressable onPress={() => toggleStar(id)} hitSlop={8} accessibilityRole="button" accessibilityLabel={on ? 'Remove from saved cards' : 'Save this card'} style={{ paddingHorizontal: 6 }}>
      <Ionicons name={on ? 'star' : 'star-outline'} size={22} color={on ? c.warn : c.primary} />
    </Pressable>
  );
}

/** Labels of a bookmarked question. Shows nothing when the question is not bookmarked. */
export function LabelRow({ id }: { id: string }) {
  const { bookmarks, labels } = useData();
  if (!bookmarks.includes(id)) return null;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12, alignItems: 'center' }}>
      <Muted>Bookmarked</Muted>
      {LABELS.map((l) => (
        <Chip key={l.key} label={l.name} on={labels[id] === l.key} onPress={() => setLabel(id, l.key)} />
      ))}
    </View>
  );
}

const shareText = (item: SessionItem) => {
  const { question: q, options, correct } = item;
  const table = q.tb ? `\n\n${q.tb.map((r) => r.join('  |  ')).join('\n')}` : '';
  const figure = q.f || q.of ? '\n\n(This question has a figure, which is not in this message.)' : '';
  const list = item.figs ? 'Options: figures A to D' : options.map((o, i) => `${String.fromCharCode(65 + i)}) ${o}`).join('\n');
  return `${q.q}${table}${figure}\n\n${list}\n\nAnswer: ${String.fromCharCode(65 + correct)}\n${q.e}`;
};

/** Bookmark, note, share and report, below an answered question. */
export function QuestionTools({ item }: { item: SessionItem }) {
  const c = useC();
  const st = useStyles(make);
  const { bookmarks, notes, flags } = useData();
  const [editing, setEditing] = useState(false);
  const id = item.question.id;
  const note = notes[id];
  const saved = bookmarks.includes(id);
  const flagged = flags.includes(id);

  const report = () => {
    if (flagged) {
      toggleFlag(id);
      return;
    }
    Alert.alert('Report this question?', 'It will be hidden from practice and tests. You can see reported questions, or bring them back, in Settings.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Report', onPress: () => toggleFlag(id) },
    ]);
  };

  const Tool = ({ icon, label, color, onPress }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; color?: string; onPress: () => void }) => (
    <Pressable onPress={onPress} style={({ pressed }) => [st.tool, pressed && { opacity: 0.6 }]} accessibilityRole="button" accessibilityLabel={label}>
      <Ionicons name={icon} size={21} color={color ?? c.primary} />
      <Text style={[st.toolText, color ? { color } : null]}>{label}</Text>
    </Pressable>
  );

  return (
    <View>
      {note ? (
        <Pressable onPress={() => setEditing(true)} style={st.note} accessibilityRole="button" accessibilityLabel={`Your note: ${note}. Tap to change`}>
          <Text style={st.noteHead}>Your note</Text>
          <Text style={st.noteText}>{note}</Text>
        </Pressable>
      ) : null}
      <View style={st.tools}>
        <Tool icon={saved ? 'bookmark' : 'bookmark-outline'} label={saved ? 'Bookmarked' : 'Bookmark'} color={saved ? c.warn : undefined} onPress={() => toggleBookmark(id)} />
        <Tool icon="create-outline" label={note ? 'Edit note' : 'Add note'} onPress={() => setEditing(true)} />
        <Tool icon="share-social-outline" label="Share" onPress={() => Share.share({ message: shareText(item) }).catch(() => {})} />
        <Tool icon={flagged ? 'flag' : 'flag-outline'} label={flagged ? 'Reported' : 'Report'} color={flagged ? c.bad : undefined} onPress={report} />
      </View>
      {editing ? <NoteEditor id={id} question={item.question.q} onClose={() => setEditing(false)} /> : null}
    </View>
  );
}

/** Full-screen editor with the text box at the top, so the keyboard never covers it. */
export function NoteEditor({ id, question, onClose }: { id: string; question: string; onClose: () => void }) {
  const c = useC();
  const st = useStyles(make);
  const [text, setText] = useState(useData().notes[id] ?? '');
  const save = () => {
    setNote(id, text);
    onClose();
  };
  return (
    <Modal visible animationType="slide" onRequestClose={save}>
      <SafeAreaProvider>
        <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
          <Header
            title="Your note"
            onBack={onClose}
            right={
              <Pressable onPress={save} hitSlop={12} accessibilityRole="button">
                <Text style={st.save}>Save</Text>
              </Pressable>
            }
          />
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16 }}>
            <TextInput
              value={text}
              onChangeText={setText}
              autoFocus
              multiline
              placeholder="A trick, a rule or why you got it wrong"
              placeholderTextColor={c.muted}
              style={st.input}
              textAlignVertical="top"
            />
            <Muted style={{ marginTop: 14 }}>{question}</Muted>
          </ScrollView>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}

const make = (c: Colors) =>
  StyleSheet.create({
    tools: { flexDirection: 'row', marginTop: 12 },
    tool: { flex: 1, alignItems: 'center', paddingVertical: 8, minHeight: 52 },
    toolText: { fontSize: 12.5, fontWeight: '700', color: c.primary, marginTop: 4 },
    note: { marginTop: 12, backgroundColor: c.warnSoft, borderRadius: 12, padding: 14 },
    noteHead: { fontSize: 13, fontWeight: '800', color: c.warn, marginBottom: 4 },
    noteText: { fontSize: 15, lineHeight: 22, color: c.text },
    save: { fontSize: 16, fontWeight: '800', color: c.primary },
    input: {
      minHeight: 130,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
      color: c.text,
      borderRadius: 12,
      padding: 14,
      fontSize: 16,
      lineHeight: 23,
    },
  });
