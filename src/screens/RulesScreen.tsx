import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Colors, useC, useStyles } from '../theme';
import { RULE_GROUPS, Rule, TAGGED, questionsOfRule } from '../data/rules';
import { Question } from '../data/topics';
import { NOTE_BY_KEY, Note } from '../data/notes';
import { RuleStat, ruleStats } from '../lib/progress';
import { paceMinutes } from '../lib/session';
import { useData } from '../lib/store';
import { Button, Card, Header, Muted, ProgressBar, Section, Stat, Tap } from '../components/ui';

const pct = (r: RuleStat) => (r.total ? Math.round((r.right / r.total) * 100) : null);

/** All rules with the user's accuracy in each. */
export default function RulesScreen({ onBack, onRule }: { onBack: () => void; onRule: (r: Rule) => void }) {
  const c = useC();
  const st = useStyles(make);
  const { stats } = useData();
  const rows = useMemo(() => ruleStats(stats), [stats]);
  return (
    <View style={{ flex: 1 }}>
      <Header title="Practice by rule" onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        <Muted>{TAGGED.toLocaleString('en-IN')} grammar questions sorted by the rule they test. Rules you have started come weakest first.</Muted>
        {RULE_GROUPS.map((g) => (
          <View key={g}>
            <Section title={g} />
            {rows
              .filter((r) => r.rule.group === g)
              .sort((a, b) => (pct(a) ?? 200) - (pct(b) ?? 200))
              .map((r) => {
                const p = pct(r);
                return (
                  <Tap key={r.rule.key} onPress={() => onRule(r.rule)} style={{ marginBottom: 8, paddingVertical: 13 }}>
                    <View style={st.row}>
                      <Text style={st.name}>{r.rule.name}</Text>
                      <Text style={[st.pct, { color: p === null ? c.muted : p >= 75 ? c.good : p >= 50 ? c.warn : c.bad }]}>{p === null ? 'New' : `${p}%`}</Text>
                    </View>
                    <Muted style={{ fontSize: 13, marginBottom: 8 }}>{r.rule.desc}</Muted>
                    <ProgressBar value={r.count ? r.done / r.count : 0} />
                    <Muted style={{ fontSize: 12.5, marginTop: 5 }}>
                      {r.done} of {r.count} done
                    </Muted>
                  </Tap>
                );
              })}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

export function RuleScreen({
  rule,
  onBack,
  onPractise,
  onTest,
  onNote,
}: {
  rule: Rule;
  onBack: () => void;
  onPractise: (title: string, qs: Question[]) => void;
  onTest: (title: string, qs: Question[], count: number) => void;
  onNote: (n: Note) => void;
}) {
  const st = useStyles(make);
  const c = useC();
  const { stats, flags } = useData();
  const all = useMemo(() => questionsOfRule(rule.key).filter((q) => !flags.includes(q.id)), [rule, flags]);
  const fresh = all.filter((q) => !stats[q.id]);
  const wrong = all.filter((q) => stats[q.id] && !stats[q.id].last);
  const r = ruleStats(stats).find((x) => x.rule.key === rule.key)!;
  const note = NOTE_BY_KEY[rule.note];
  const n = Math.min(25, all.length);
  return (
    <View style={{ flex: 1 }}>
      <Header title={rule.name} onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        <Card>
          <View style={{ flexDirection: 'row' }}>
            <Stat n={all.length} label="Questions" />
            <Stat n={r.done} label="Done" />
            <Stat n={pct(r) === null ? '–' : `${pct(r)}%`} label="Accuracy" />
          </View>
        </Card>
        {note ? (
          <Tap onPress={() => onNote(note)} style={{ marginTop: 12 }}>
            <Text style={[st.name, { color: c.primary }]}>Read the rules first</Text>
            <Muted style={{ marginTop: 2 }}>
              {note.title}: {note.rules.length} rules with examples
            </Muted>
          </Tap>
        ) : null}
        <Button label={`New questions (${fresh.length})`} disabled={!fresh.length} onPress={() => onPractise(rule.name, fresh)} style={{ marginTop: 20 }} />
        <Button label={`My mistakes (${wrong.length})`} kind="secondary" disabled={!wrong.length} onPress={() => onPractise(rule.name, wrong)} style={{ marginTop: 12 }} />
        <Button label={`Practise all (${all.length})`} kind="secondary" onPress={() => onPractise(rule.name, all)} style={{ marginTop: 12 }} />
        <Button label={`Timed test: ${n} questions, ${paceMinutes(n)} min`} kind="secondary" onPress={() => onTest(`${rule.name} test`, all, n)} style={{ marginTop: 12 }} />
      </ScrollView>
    </View>
  );
}

const make = (c: Colors) =>
  StyleSheet.create({
    row: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
    name: { fontSize: 16, fontWeight: '700', color: c.text, flexShrink: 1 },
    pct: { fontSize: 15, fontWeight: '800' },
  });
