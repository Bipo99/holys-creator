// Pure: decides recipients and builds the two notification emails (spec: in revisione → client, approved/changes → staff).
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function layout({ heading, lines, quote, cta, link }) {
  const html = `<!DOCTYPE html><html lang="it"><body style="margin:0;background:#04070a;font-family:Arial,Helvetica,sans-serif;color:#eaf4f8">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#04070a;padding:32px 16px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#0a131a;border:1px solid #1c3140;border-radius:16px;padding:32px">
<tr><td style="font-weight:900;letter-spacing:.04em;font-size:15px;color:#eaf4f8">HOLYS <span style="font-weight:400">CREATOR</span></td></tr>
<tr><td style="padding-top:24px;font-size:24px;font-weight:800;line-height:1.2;color:#eaf4f8">${esc(heading)}</td></tr>
${lines.map((l) => `<tr><td style="padding-top:12px;font-size:16px;line-height:1.55;color:#9ec3d3">${esc(l)}</td></tr>`).join('')}
${quote ? `<tr><td style="padding-top:16px"><div style="border-left:3px solid #ff9d8a;padding:8px 14px;color:#eaf4f8;font-size:15px;line-height:1.5">${esc(quote)}</div></td></tr>` : ''}
<tr><td style="padding-top:28px"><a href="${esc(link)}" style="display:inline-block;background:#eaf4f8;color:#04070a;text-decoration:none;font-weight:700;border-radius:999px;padding:13px 24px">${esc(cta)}</a></td></tr>
<tr><td style="padding-top:28px;font-size:12px;color:#7f9faf">Ricevi questa email perché hai accesso all'area clienti Holys Creator.</td></tr>
</table></td></tr></table></body></html>`;
  const text = [heading, '', ...lines, ...(quote ? ['', `«${quote}»`] : []), '', `${cta}: ${link}`].join('\n');
  return { html, text };
}

export function buildNotification(event, ctx) {
  const { post, clientName, clientUsers = [], staffUsers = [], actorName, siteUrl } = ctx;
  const link = `${siteUrl}/area/#/post/${post.id}`;
  let to, subject, body;

  if (event.kind === 'stage_change' && event.to_stage === 'in_revisione') {
    to = clientUsers;
    subject = `Da approvare: «${post.title}»`;
    body = layout({ heading: 'Un post aspetta il tuo ok', lines: [`La bozza di «${post.title}» è pronta. Guardala e scegli se approvarla o chiedere modifiche.`], cta: 'Apri il post', link });
  } else if (event.kind === 'approved') {
    to = staffUsers;
    subject = `Approvato: «${post.title}» (${clientName})`;
    body = layout({ heading: 'Post approvato', lines: [`${actorName || 'Il cliente'} di ${clientName} ha approvato «${post.title}».`], cta: 'Apri il post', link });
  } else if (event.kind === 'changes_requested') {
    to = staffUsers;
    subject = `Modifiche richieste: «${post.title}» (${clientName})`;
    body = layout({ heading: 'Il cliente chiede modifiche', lines: [`${actorName || 'Il cliente'} di ${clientName} ha chiesto modifiche a «${post.title}».`], quote: event.note, cta: 'Apri il post', link });
  } else {
    return null;
  }

  const emails = to.map((u) => u.email).filter(Boolean);
  if (!emails.length) return null;
  return { to: emails, subject, ...body };
}
