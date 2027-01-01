const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);

export const makeMetabolicReport = sections => {
  const title = 'Dreamer · Resumo físico e nutricional';
  const note = 'Estimativas para adultos. Água total inclui alimentos e bebidas. Revise as metas com um nutricionista.';
  const text = [`🏋️ *${title}*`, ...sections.flatMap(({ title: heading, emoji, rows }) => [
    '', `${emoji} *${heading}*`, ...rows.map(([label, value]) => `• ${label} — ${value}`),
  ]), '', `ℹ️ ${note}`].join('\n');
  const html = `<h2>🏋️ ${escapeHtml(title)}</h2>${sections.map(({ title: heading, emoji, rows }) =>
    `<h3>${emoji} ${escapeHtml(heading)}</h3><ul>${rows.map(([label, value]) =>
      `<li><strong>${escapeHtml(label)}</strong> — ${escapeHtml(value)}</li>`).join('')}</ul>`
  ).join('')}<p>ℹ️ ${escapeHtml(note)}</p>`;
  return { text, html };
};
