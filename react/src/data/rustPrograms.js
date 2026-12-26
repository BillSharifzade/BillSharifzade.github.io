// Ten open-source programs in Rust, for the "~/rust" window in Selected
// Projects. Each is named after something in the sky: `ra` (hours) and `dec`
// (degrees) are its real position, `mag` how large its star is drawn, and
// `label` the side its name goes on in the map. Every `proof` is a figure from
// the project's own docs, measured on one laptop.
export const rustPrograms = [
  {
    repo: 'pleiades',
    kind: 'Private network',
    blurb: 'An encrypted network between your own machines, with no server in the middle.',
    proof: '3.07 Gbit/s, level with WireGuard',
    ra: 3.78, dec: 24.1, mag: 6, label: 'below',
  },
  {
    repo: 'protostar',
    kind: 'AI inference',
    blurb: 'Runs language models on an ordinary processor, with no ML framework underneath.',
    proof: '187 tokens/s on a 135M model',
    ra: 4.67, dec: 26.1, mag: 4, label: 'above',
  },
  {
    repo: 'bellatrix',
    kind: 'Sandbox',
    blurb: 'Runs programs you don’t trust, without root, then attacks itself to prove each wall holds.',
    proof: '33 of 33 escape attempts stopped',
    ra: 5.42, dec: 6.4, mag: 6, label: 'below',
  },
  {
    repo: 'umbra',
    kind: 'Backups',
    blurb: 'Encrypted backups that tell the storage as little as possible about what it holds.',
    proof: '300 MiB saved in 0.72 s, restic 1.79 s',
    // Not a star: Earth's shadow, where it was on 25 December 2026.
    ra: 6.27, dec: 23.4, mag: 7, label: 'above', shadow: true,
  },
  {
    repo: 'castor',
    kind: 'Database',
    blurb: 'A replicated store that speaks the Redis protocol and outlives a dead server.',
    proof: '366,272 simulated crashes, no wrong answer',
    ra: 7.58, dec: 31.9, mag: 6, label: 'right',
  },
  {
    repo: 'spica',
    kind: 'Load tester',
    blurb: 'Load-tests web servers, and can’t be fooled when the server freezes.',
    proof: '270,016 requests/s in 16 MiB of memory',
    ra: 13.42, dec: -11.2, mag: 7, label: 'above',
  },
  {
    repo: 'proxima',
    kind: 'AI gateway',
    blurb: 'One address in front of several AI providers, with a spending limit for each key.',
    proof: '1.2 ms added to a typical request',
    ra: 14.5, dec: -62.7, mag: 4, label: 'right',
  },
  {
    repo: 'antares',
    kind: 'Intrusion sensor',
    blurb: 'Watches network traffic and explains what looks like an attack.',
    proof: '178 of 195 planted attacks found',
    ra: 16.48, dec: -26.4, mag: 7, label: 'right',
  },
  {
    repo: 'altair',
    kind: 'Vector search',
    blurb: 'Finds the most similar items among 100,000 in a fraction of a millisecond.',
    proof: '0.05 ms a search, 97% of true matches',
    ra: 19.85, dec: 8.9, mag: 7, label: 'right',
  },
  {
    repo: 'cepheid',
    kind: 'Metrics',
    blurb: 'Records a service’s health and plays it as music, so you can hear a problem start.',
    proof: '4.8 million samples taken in per second',
    ra: 22.49, dec: 58.4, mag: 5, label: 'below',
  },
].map((p) => ({ ...p, href: `https://github.com/BillSharifzade/${p.repo}` }))
