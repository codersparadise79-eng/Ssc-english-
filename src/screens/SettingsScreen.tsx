import React from 'react';
import { Alert, Linking, ScrollView, Text, View } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { ThemeMode, useC } from '../theme';
import { dayKey, exportText, getData, importText, resetAll, setSettings, toggleFlag, useData } from '../lib/store';
import { setReminder, syncReminder } from '../lib/reminder';
import { QUESTION_BY_ID, TOPIC_BY_KEY, plainText } from '../data/topics';
import { Button, Card, Chip, Header, Muted, QText, Section } from '../components/ui';
import ExamDate from '../components/ExamDate';

export default function SettingsScreen({ onBack }: { onBack: () => void }) {
  const c = useC();
  const { settings, flags } = useData();

  const remind = async (hour: number | null) => {
    try {
      if (await setReminder(hour)) {
        setSettings({ remind: hour });
        return;
      }
      Alert.alert('Notifications are off', 'Allow notifications for SSC Reasoning in your phone settings, then choose the time again.', [
        { text: 'Not now', style: 'cancel' },
        { text: 'Open settings', onPress: () => Linking.openSettings() },
      ]);
    } catch {
      Alert.alert('The reminder could not be set', 'Please try again.');
    }
  };

  const backup = async () => {
    try {
      const f = new File(Paths.cache, `ssc-reasoning-backup-${dayKey()}.json`);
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
            if (ok) syncReminder(getData().settings.remind).catch(() => {});
            Alert.alert(ok ? 'Backup restored' : 'Not a backup file', ok ? undefined : 'Choose a file named ssc-reasoning-backup-….json.');
          },
        },
      ]);
    } catch {
      Alert.alert('Could not open the file', 'Please try again and choose the backup file.');
    }
  };

  const reset = () =>
    Alert.alert('Reset all progress?', 'This deletes your answers, bookmarks, notes, saved cards, your own cards, flashcards, streak and test history. It cannot be undone.', [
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

        <Section title="Daily reminder" />
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {([null, 6, 7, 8, 13, 18, 20, 21, 22] as (number | null)[]).map((h) => (
            <Chip key={String(h)} label={h === null ? 'Off' : `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`} on={settings.remind === h} onPress={() => remind(h)} />
          ))}
        </View>

        <Section title="Exam date" />
        <ExamDate />

        <Section title="Practice" />
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Chip label="Wait for me" on={!settings.autoNext} onPress={() => setSettings({ autoNext: false })} />
          <Chip label="Next question by itself" on={settings.autoNext} onPress={() => setSettings({ autoNext: true })} />
        </View>
        <Muted style={{ marginTop: 6 }}>What happens after a correct answer. Wrong answers always wait, so you can read the explanation.</Muted>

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
          <QText text="If CAT is coded as DBU, how will DOG be coded?" />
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
                {plainText(q)}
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
