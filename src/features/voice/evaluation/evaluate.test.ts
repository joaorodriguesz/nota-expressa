import { evaluate } from './evaluate';

const MIN_ACCURACY = 0.97;

it('keeps speech interpretation above the minimum accuracy', () => {
  const report = evaluate();
  const summary = [
    `Data: ${report.correct}/${report.checks} (${(report.accuracy * 100).toFixed(1)}%)`,
    `Quotes with nothing to fix: ${report.perfectQuotes}/${report.quotes}`,
    ...report.mistakes.map(
      ({ category, expected, received, speech }) =>
        `- ${category}: expected "${expected}", got "${received}"\n  in "${speech}"`,
    ),
  ].join('\n');
  if (process.env.VOICE_REPORT) process.stdout.write(`\n${summary}\n`);
  if (report.accuracy < MIN_ACCURACY) throw new Error(summary);
});
