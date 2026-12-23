import React, { useState } from 'react';
import { TextInput, View } from 'react-native';
import { useC } from '../theme';
import { setSettings, useData } from '../lib/store';
import { daysToExam, readDate, showDate } from '../lib/progress';
import { Chip, Muted } from './ui';

const inMonths = (n: number) => {
  const d = new Date();
  d.setMonth(d.getMonth() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Text box for the exam date. The date is saved as soon as it is complete. */
export default function ExamDate({ shortcuts }: { shortcuts?: boolean }) {
  const c = useC();
  const { settings } = useData();
  const [text, setText] = useState(settings.exam ? showDate(settings.exam) : '');
  const days = daysToExam(settings.exam);

  const type = (typed: string) => {
    // Only digits are needed; the slashes are put in automatically
    const n = typed.replace(/\D/g, '').slice(0, 8);
    const t = [n.slice(0, 2), n.slice(2, 4), n.slice(4)].filter(Boolean).join('/');
    setText(t);
    if (!t) setSettings({ exam: null });
    else {
      const d = n.length === 8 ? readDate(t) : null;
      if (d) setSettings({ exam: d });
    }
  };
  const choose = (iso: string) => {
    setText(showDate(iso));
    setSettings({ exam: iso });
  };

  const note = !text
    ? 'Your study plan and the countdown on the Home page use this date.'
    : text.length < 10 || !readDate(text)
      ? 'Type day, month and year, for example 15/09/2027.'
      : days! < 0
        ? 'This date is over.'
        : days === 0
          ? 'That is today.'
          : `${days} ${days === 1 ? 'day' : 'days'} to go.`;

  return (
    <View>
      <TextInput
        value={text}
        onChangeText={type}
        placeholder="DD/MM/YYYY"
        placeholderTextColor={c.muted}
        keyboardType="number-pad"
        maxLength={10}
        accessibilityLabel="Exam date"
        style={{ borderWidth: 1, borderColor: c.border, backgroundColor: c.card, color: c.text, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, fontSize: 16 }}
      />
      <Muted style={{ marginTop: 6 }}>{note}</Muted>
      {shortcuts ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
          {[1, 2, 3, 6, 9].map((n) => (
            <Chip key={n} label={n === 1 ? 'In 1 month' : `In ${n} months`} on={settings.exam === inMonths(n)} onPress={() => choose(inMonths(n))} />
          ))}
        </View>
      ) : null}
    </View>
  );
}
