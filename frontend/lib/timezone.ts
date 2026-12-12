// Resolve a wall-clock time in an IANA zone and reject skipped times at DST changes.
export function utcStart(date: string, time: string, zone: string) {
  const target = Date.parse(date + "T" + time + ":00Z");
  if (!Number.isFinite(target))
    throw new Error("Choose a valid start date and time.");
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
  let guess = target;
  for (let i = 0; i < 5; i++) {
    const fields = Object.fromEntries(
      parts.formatToParts(guess).map((p) => [p.type, p.value]),
    );
    const wall = Date.UTC(
      +fields.year,
      +fields.month - 1,
      +fields.day,
      +fields.hour,
      +fields.minute,
    );
    if (wall === target) return new Date(guess).toISOString();
    guess += target - wall;
  }
  throw new Error(
    "That local time does not exist in the selected time zone. Choose another time.",
  );
}
