// Próba T1: wyłącznie zapytania GET do Habitiki. Zapisuje tylko Daily o nazwie zaczynającej się od "T1 ".
// Token jest wpisywany ręcznie, nie jest wyświetlany ani zapisywany.
import { mkdir, writeFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';

const label = process.argv[2];
if (!/^[a-z0-9-]+$/.test(label ?? '')) {
  console.error('Podaj nazwę odczytu, np. 1-start');
  process.exit(1);
}

let muted = false;
const output = new Writable({
  write(chunk, _encoding, done) {
    if (!muted) process.stdout.write(chunk);
    done();
  },
});
const terminal = createInterface({ input: process.stdin, output, terminal: process.stdin.isTTY });
const lines = terminal[Symbol.asyncIterator]();
async function ask(question, secret = false) {
  process.stdout.write(question);
  muted = secret;
  const { value } = await lines.next();
  muted = false;
  if (secret) process.stdout.write('\n');
  return (value ?? '').trim();
}
const id = await ask('Habitica User ID: ');
const key = await ask('Habitica API Token (niewidoczny): ', true);
terminal.close();

async function get(path) {
  const response = await fetch(`https://habitica.com/api/v3${path}`, {
    headers: { 'x-api-user': id, 'x-api-key': key, 'x-client': `${id}-task-manager-notion` },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`Habitica odpowiedziała kodem ${response.status}`);
  return (await response.json()).data;
}

try {
  const takenAt = new Date();
  const user = await get(
    '/user?userFields=preferences.dayStart,preferences.timezoneOffset,preferences.sleep,lastCron,history.exp',
  );
  const { dayStart = 0, timezoneOffset = 0, sleep = false } = user.preferences ?? {};
  const local = new Date(takenAt.getTime() - (timezoneOffset * 60 + dayStart * 3600) * 1000);
  local.setUTCDate(local.getUTCDate() - ((local.getUTCDay() + 6) % 7));
  const monday = local.toISOString().slice(0, 10);

  const isTest = (task) => task.text?.startsWith('T1 ');
  const current = (await get('/tasks/user?type=dailys')).filter(isTest);
  const fromMonday = (await get(`/tasks/user?type=dailys&dueDate=${monday}`)).filter(isTest);
  const recent = (entry) => entry && new Date(entry.date).getTime() > takenAt.getTime() - 8 * 86400000;

  const result = {
    label,
    takenAt: takenAt.toISOString(),
    preferences: { dayStart, timezoneOffset, sleep },
    lastCron: user.lastCron ?? null,
    dayStarts: (user.history?.exp ?? []).filter(recent).map(({ date }) => date),
    monday,
    dailies: current.map((task) => {
      const scheduled = fromMonday.find((item) => item.id === task.id);
      return {
        name: task.text,
        completed: task.completed,
        isDue: task.isDue,
        frequency: task.frequency,
        everyX: task.everyX,
        repeat: task.repeat,
        startDate: task.startDate,
        history: (task.history ?? []).filter(recent),
        mondayIsDue: scheduled?.isDue,
        mondayNextDue: scheduled?.nextDue,
      };
    }),
  };
  const folder = new URL('./odczyty/', import.meta.url);
  await mkdir(folder, { recursive: true });
  await writeFile(new URL(`${label}.json`, folder), `${JSON.stringify(result, null, 2)}\n`, { flag: 'wx' });
  console.log(`Zapisano odczyty/${label}.json; zadania T1: ${result.dailies.length}`);
  for (const task of result.dailies)
    console.log(`- ${task.name}: wykonane=${task.completed}, wpisy=${task.history.length}`);
} catch (error) {
  console.error(error.code === 'EEXIST' ? `Odczyt ${label} już istnieje.` : `Błąd: ${error.message}`);
  process.exitCode = 1;
}
