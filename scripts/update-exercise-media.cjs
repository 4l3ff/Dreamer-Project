const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const directory = path.join(root, 'frontend/public/exercises/exercisesdb');
const importsFile = path.join(root, 'frontend/src/exerciseMediaImports.json');
const imports = fs.existsSync(importsFile) ? JSON.parse(fs.readFileSync(importsFile, 'utf8')) : {};
const aliases = {
  incline_barbell_press: ['barbell-incline-bench-press'],
  bent_over_triceps_extension: ['dumbbell-standing-bent-over-two-arm-triceps-extension'],
  hip_abduction_machine: ['hip-abduction'],
  cable_curl: ['cable-curl'],
  chest_supported_tbar_row: ['chest-supported-t-bar-row'],
  seated_row_pronated: ['remada-pronada-maquina'],
  crossover_polia: ['cable-crossover', 'cable-crossover-fly'],
  crucifixo: ['dumbbell-fly', 'flat-dumbbell-fly'],
  push_up: ['push-up', 'pushup'],
  triceps_kickback: ['coice-duplo', 'triceps-coice-com-halteres', 'double-dumbbell-triceps-kickback', 'tricep-kickback'],
  skullcrusher: ['overhead-triceps-extension', 'barbell-skull-crusher', 'lying-barbell-triceps-extension'],
  french_press: ['overhead-triceps-extension', 'dumbbell-overhead-triceps-extension', 'double-dumbbell-overhead-triceps-extension'],
  bike: ['stationary-bike', 'stationary-cycling'],
  dumbbell_lunge: ['dumbbell-lunge', 'dumbbell-reverse-lunge'],
  sumo_deadlift: ['sumo-deadlift'],
  leg_extension: ['leg-extension'],
  calf_raise: ['standing-calf-raise'],
  mobility_upper: ['arm-circles'],
  cavalinho_row: ['t-bar-row', 'tbar-row'],
  pulldown: ['straight-arm-pulldown'],
  simultaneous_curl: ['band-biceps-curl', 'alternating-dumbbell-curl', 'alternating-dumbbell-biceps-curl', 'rosca-alternada-com-halteres'],
  ez_bar_curl: ['ez-bar-curl', 'ez-bar-biceps-curl'],
  alternating_hammer_curl: ['hammer-curl', 'alternating-hammer-curl'],
  scott_curl: ['preacher-curl', 'dumbbell-preacher-curl', 'ez-bar-preacher-curl'],
  hip_thrust: ['hip-thrust', 'barbell-hip-thrust'],
  glute_max: ['cable-glute-kickback', 'cable-kickback', 'glute-kickback'],
  lying_leg_curl: ['seated-leg-curl'],
  standing_leg_curl: ['standing-leg-curl'],
  leg_press_calf: ['calf-press', 'leg-press-calf-raise', 'panturrilha-no-leg-press-45'],
  stiff: ['romanian-deadlift', 'stiff-leg-deadlift'],
  diagonal_shoulder_raise: ['dumbbell-lateral-raise', 'dumbbell-scaption-raise', 'scaption-raise'],
  barbell_shoulder_press: ['barbell-shoulder-press', 'overhead-barbell-press', 'overhead-press'],
  arnold_press: ['arnold-press', 'dumbbell-arnold-press'],
  dumbbell_upright_row: ['dumbbell-upright-row'],
  cable_trap_raise: ['cable-shrug'],
  band_biceps_curl: ['band-biceps-curl', 'resistance-band-biceps-curl'],
  triceps_kickback_unilateral: ['tricep-kickback', 'single-arm-dumbbell-triceps-kickback'],
  romanian_deadlift: ['romanian-deadlift'],
  hammer_curl: ['hammer-curl'],
};
const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const files = fs.readdirSync(directory).filter(name => fs.statSync(path.join(directory, name)).isFile());
const mediaTypes = { '.mp4': 'video/mp4', '.gif': 'image/gif', '.webp': 'image/webp',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png' };
const media = files.filter(name => mediaTypes[path.extname(name).toLowerCase()]
  && !/-poster$/i.test(path.parse(name).name));
const posters = files.filter(name => /-poster$/i.test(path.parse(name).name)
  && /\.(jpg|jpeg|png|webp)$/i.test(name));
const url = name => '/exercises/exercisesdb/' + encodeURIComponent(name);
const manifest = {};
const entries = [
  ...Object.entries(aliases).map(([id, names]) => ['builtin_' + id, names]),
  ['repdb_bicep-curl', ['dumbbell-biceps-curl']],
];
entries.forEach(([id, names]) => {
  const file = names.flatMap(name => {
    const imported = Object.entries(imports).filter(([original]) => normalize(path.parse(original).name) === normalize(name))
      .map(([, copy]) => copy).filter(copy => media.includes(copy));
    return [...media.filter(item => normalize(path.parse(item).name) === normalize(name)), ...imported];
  })[0];
  if (!file) return;
  const poster = posters.find(item => normalize(path.parse(item).name) === normalize(path.parse(file).name + '-poster'));
  manifest[id] = {
    media: url(file),
    image: url(file),
    mediaType: mediaTypes[path.extname(file).toLowerCase()],
    poster: poster ? url(poster) : null,
  };
});
fs.writeFileSync(path.join(root, 'frontend/src/exerciseMediaManifest.json'), JSON.stringify(manifest, null, 2) + '\n');
