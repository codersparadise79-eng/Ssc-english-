import React from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { ThemeMode, useC } from '../theme';
import { dayKey, exportText, importText, resetAll, setSettings, toggleFlag, useData } from '../lib/store';
import { QUESTION_BY_ID, TOPIC_BY_KEY } from '../data/topics';
import { Button, Card, Chip, Header, Muted, RichText, Section } from '../components/ui';

export default function SettingsScreen({ onBack }: { onBack: () => void }) {
  const c = useC();
  const { settings, flags } = useData();

  const backup = async () => {
    try {
      const f = new File(Paths.cache, `ssc-english-backup-${dayKey()}.json`);
      if (f.exists) f.delete();
      f.create();
      f.write(exportText());
      await Sharing.shareAsync(f.uri, { mimeType: 'application/json', dialogTitle: 'Save your backup' });
    } catch {
      Alert.alert('Backup failed', 'The backup file could not be created. Please try again.');
    }
  };

  const restore = async () => {
    try {
      const r = await File.pickFileAsync({ mimeTypes: '*/*' });
      if (r.canceled) return;
      const text = await r.result.text();
      Alert.alert('Restore this backup?', 'It replaces the progress now on this phone.', [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Restore',
          onPress: () => {
            const ok = importText(text);
            Alert.alert(ok ? 'Backup restored' : 'Not a backup file', ok ? undefined : 'Choose a file named ssc-english-backup-….json.');
          },
        },
      ]);
    } catch {
      Alert.alert('Could not open the file', 'Please try again and choose the backup file.');
    }
  };

  const reset = () =>
    Alert.alert('Reset all progress?', 'This deletes your answers, bookmarks, flashcards, streak and test history. It cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: resetAll },
    ]);

  return (
    <View style={{ flex: 1 }}>
      <Header title="Settings" onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 0, paddingBottom: 40 }}>
        <Section title="Daily goal" />
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {[20, 50, 100, 150, 200].map((n) => (
            <Chip key={n} label={`${n} questions`} on={settings.goal === n} onPress={() => setSettings({ goal: n })} />
          ))}
        </View>

        <Section title="Appearance" />
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {(['system', 'light', 'dark'] as ThemeMode[]).map((m) => (
            <Chip key={m} label={m === 'system' ? 'Same as phone' : m === 'light' ? 'Light' : 'Dark'} on={settings.theme === m} onPress={() => setSettings({ theme: m })} />
          ))}
        </View>

        <Section title="Text size" />
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {([[0.9, 'Small'], [1, 'Normal'], [1.15, 'Large'], [1.3, 'Extra large']] as [number, string][]).map(([v, l]) => (
            <Chip key={l} label={l} on={settings.font === v} onPress={() => setSettings({ font: v })} />
          ))}
        </View>
        <Card style={{ marginTop: 10 }}>
          <RichText text="She has been [working] here for ten years." />
        </Card>

        <Section title="Backup" />
        <Muted style={{ marginBottom: 12 }}>
          Your progress is stored only on this phone. Save a backup file to Drive or WhatsApp before you change phones or uninstall the app.
        </Muted>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button label="Save backup" onPress={backup} style={{ flex: 1 }} />
          <Button label="Restore" kind="secondary" onPress={restore} style={{ flex: 1 }} />
        </View>

        <Section title={`Reported questions (${flags.length})`} />
        {flags.length === 0 ? <Muted>Questions you report as wrong are hidden and listed here.</Muted> : null}
        {flags.map((id) => {
          const q = QUESTION_BY_ID[id];
          if (!q) return null;
          return (
            <Card key={id} style={{ marginBottom: 8 }}>
              <Muted style={{ fontSize: 13 }}>
                {TOPIC_BY_KEY[q.topic].name} · {id}
              </Muted>
              <Text style={{ color: c.text, fontSize: 15, marginTop: 4, lineHeight: 21 }} numberOfLines={3}>
                {q.q}
              </Text>
              <Text style={{ color: c.primary, fontWeight: '700', marginTop: 8 }} onPress={() => toggleFlag(id)} accessibilityRole="button">
                Bring back
              </Text>
            </Card>
          );
        })}

        <Section title="Start again" />
        <Button label="Reset all progress" kind="secondary" onPress={reset} />
      </ScrollView>
    </View>
  );
}
